from datetime import datetime, time, timedelta

import pytz

from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError


class ClinicAppointment(models.Model):
    _name = "clinic.appointment"
    _description = "Clinic Appointment"
    _inherit = ["mail.thread", "mail.activity.mixin"]
    _order = "start, number"

    patient_id = fields.Many2one("res.partner", required=True, tracking=True)
    phone = fields.Char(related="patient_id.phone", readonly=False)
    doctor_id = fields.Many2one("clinic.doctor", required=True, index=True, tracking=True, group_expand="_expand_doctors")
    start = fields.Datetime(required=True, tracking=True, index=True)
    start_time = fields.Char(compute="_compute_start_time", string="Time")
    minutes = fields.Integer(compute="_compute_minutes", store=True, readonly=False, precompute=True)
    stop = fields.Datetime(compute="_compute_stop", store=True)
    number = fields.Integer(string="Queue No.", readonly=True, copy=False, help="Given when the patient arrives.")
    state = fields.Selection(
        [("booked", "Booked"), ("waiting", "Waiting"), ("inside", "With the doctor"), ("done", "Done"), ("missed", "Did not come")],
        default="booked", required=True, tracking=True, copy=False, group_expand=True,
    )
    reason = fields.Char(string="Reason for Visit")
    color = fields.Integer(related="doctor_id.color")

    @api.depends("patient_id", "number")
    def _compute_display_name(self):
        for visit in self:
            visit.display_name = f"{visit.number}. {visit.patient_id.name}" if visit.number else visit.patient_id.name

    @api.depends("start")
    @api.depends_context("tz")
    def _compute_start_time(self):
        for visit in self:
            visit.start_time = visit.start and fields.Datetime.context_timestamp(visit, visit.start).strftime("%H:%M")

    @api.depends("doctor_id")
    def _compute_minutes(self):
        for visit in self:
            visit.minutes = visit.doctor_id.visit_minutes or 15

    @api.depends("start", "minutes")
    def _compute_stop(self):
        for visit in self:
            visit.stop = visit.start and visit.start + timedelta(minutes=visit.minutes)

    @api.model
    def _expand_doctors(self, doctors, domain):
        return self.env["clinic.doctor"].search([])

    @api.constrains("start", "minutes", "doctor_id", "state")
    def _check_clash(self):
        for visit in self:
            if visit.minutes < 5:
                raise ValidationError(_("A visit takes at least 5 minutes."))
            if visit.state in ("done", "missed"):
                continue
            # two visits clash when each one starts before the other ends; back to back is fine
            clash = self.search([
                ("id", "!=", visit.id), ("doctor_id", "=", visit.doctor_id.id), ("state", "not in", ("done", "missed")),
                ("start", "<", visit.stop), ("stop", ">", visit.start),
            ], limit=1)
            if clash:
                when = fields.Datetime.context_timestamp(self, clash.start).strftime("%H:%M")
                raise ValidationError(_("%(doctor)s already has a visit at %(time)s.", doctor=visit.doctor_id.name, time=when))

    @api.model
    def _day_domain(self, day):
        """The day as the clinic lives it, in the user's time zone, not in UTC."""
        zone = pytz.timezone(self.env.context.get("tz") or self.env.user.tz or self.env.company.partner_id.tz or "UTC")
        begin = zone.localize(datetime.combine(day, time.min)).astimezone(pytz.utc).replace(tzinfo=None)
        end = zone.localize(datetime.combine(day + timedelta(days=1), time.min)).astimezone(pytz.utc).replace(tzinfo=None)
        return [("start", ">=", begin), ("start", "<", end)]

    def _next_number(self):
        self.ensure_one()
        # touch the doctor row: if two receptionists press at the same moment, PostgreSQL makes the second one
        # fail and Odoo runs it again, so the same number is never given twice
        self.env.cr.execute("UPDATE clinic_doctor SET write_date = write_date WHERE id = %s", [self.doctor_id.id])
        day = fields.Datetime.context_timestamp(self, self.start).date()
        last = self.search([("doctor_id", "=", self.doctor_id.id), ("number", ">", 0), *self._day_domain(day)],
                           order="number desc", limit=1)
        return last.number + 1

    def action_arrive(self):
        for visit in self:
            if visit.state not in ("booked", "missed"):
                raise UserError(_("%s already has a place in the queue.", visit.patient_id.name))
            if fields.Datetime.context_timestamp(visit, visit.start).date() != fields.Date.context_today(visit):
                raise UserError(_("This visit is not today."))
            visit.write({"number": visit._next_number(), "state": "waiting"})

    def action_call(self):
        """Call this patient in; whoever was inside is finished."""
        self.ensure_one()
        if self.state != "waiting":
            raise UserError(_("Only a patient who is waiting can be called in."))
        self.search([("doctor_id", "=", self.doctor_id.id), ("state", "=", "inside")]).write({"state": "done"})
        self.state = "inside"

    def action_done(self):
        if any(visit.state != "inside" for visit in self):
            raise UserError(_("The patient is not with the doctor."))
        self.write({"state": "done"})

    def action_missed(self):
        if any(visit.state not in ("booked", "waiting") for visit in self):
            raise UserError(_("This visit already started."))
        self.write({"state": "missed"})
