import secrets

from odoo import fields, models


class ClinicDoctor(models.Model):
    _name = "clinic.doctor"
    _description = "Doctor"
    _order = "name"

    name = fields.Char(required=True, translate=True)
    specialty = fields.Char(translate=True)
    active = fields.Boolean(default=True)
    color = fields.Integer()
    visit_minutes = fields.Integer(string="Usual Visit (minutes)", default=15, required=True)
    screen_token = fields.Char(default=lambda self: secrets.token_urlsafe(16), copy=False, readonly=True,
                               groups="clinic_queue.group_reception")

    _sql_constraints = [
        ("visit_minutes_range", "CHECK(visit_minutes BETWEEN 5 AND 240)", "A visit takes between 5 and 240 minutes."),
        ("token_uniq", "unique(screen_token)", "This screen link is already in use."),
    ]

    def action_open_screen(self):
        self.ensure_one()
        return {"type": "ir.actions.act_url", "url": f"/clinic/screen/{self.screen_token}", "target": "new"}

    def action_new_screen_link(self):
        """The old link stops working at once."""
        for doctor in self:
            doctor.screen_token = secrets.token_urlsafe(16)

    def _screen_data(self):
        """What the waiting room may see: numbers only, never a patient's name."""
        self.ensure_one()
        today = self.env["clinic.appointment"]._day_domain(fields.Date.context_today(self))
        queue = self.env["clinic.appointment"].search([("doctor_id", "=", self.id), *today], order="number")
        inside = queue.filtered(lambda a: a.state == "inside")[:1]
        waiting = queue.filtered(lambda a: a.state == "waiting")
        return {
            "doctor": self.name,
            "specialty": self.specialty or "",
            "now": inside.number or 0,
            "next": waiting[:4].mapped("number"),
            "waiting": len(waiting),
            "minutes": len(waiting) * self.visit_minutes,
        }
