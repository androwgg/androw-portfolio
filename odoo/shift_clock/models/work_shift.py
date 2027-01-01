from datetime import datetime, time, timedelta

import pytz

from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError

DAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
# how long before the shift a check-in still belongs to it
EARLY = timedelta(hours=4)


class WorkShift(models.Model):
    _name = "work.shift"
    _description = "Shift"
    _order = "start, name"

    name = fields.Char(required=True, translate=True)
    start = fields.Float(required=True, default=9)
    end = fields.Float(required=True, default=17, help="An end before the start means the shift ends the next day.")
    grace = fields.Integer(string="Grace (minutes)", default=10, help="Coming this late is not counted.")
    mon = fields.Boolean(string="Monday", default=True)
    tue = fields.Boolean(string="Tuesday", default=True)
    wed = fields.Boolean(string="Wednesday", default=True)
    thu = fields.Boolean(string="Thursday", default=True)
    fri = fields.Boolean(string="Friday")
    sat = fields.Boolean(string="Saturday", default=True)
    sun = fields.Boolean(string="Sunday", default=True)
    employee_ids = fields.One2many("hr.employee", "shift_id", string="People")
    hours = fields.Float(compute="_compute_hours")

    _sql_constraints = [
        ("times", "CHECK(start >= 0 AND start < 24 AND \"end\" >= 0 AND \"end\" < 24 AND start <> \"end\")", "Check the start and end of the shift."),
        ("grace_range", "CHECK(grace >= 0 AND grace <= 120)", "The grace is between 0 and 120 minutes."),
    ]

    @api.depends("start", "end")
    def _compute_hours(self):
        for shift in self:
            shift.hours = (shift.end - shift.start) % 24

    def _works_on(self, day):
        self.ensure_one()
        return self[DAYS[day.weekday()]]

    def _span(self, day, tz):
        """The shift of that day as two UTC moments, the way attendances are stored."""
        self.ensure_one()
        first = datetime.combine(day, time()) + timedelta(hours=self.start)
        return tuple(tz.localize(moment).astimezone(pytz.utc).replace(tzinfo=None) for moment in (first, first + timedelta(hours=self.hours)))


class HrEmployee(models.Model):
    _inherit = "hr.employee"

    shift_id = fields.Many2one("work.shift", string="Shift", groups="hr.group_hr_user", tracking=True)
    shift_from = fields.Date(string="On Shift Since", groups="hr.group_hr_user", default=fields.Date.context_today, help="Days before this date are not counted.")

    def _shift_days(self, first, last):
        """{employee: [one dict for each day]}, with the state of every day from the clock and the excuses."""
        now, out = fields.Datetime.now(), {}
        clock = self.env["hr.attendance"].search([("employee_id", "in", self.ids), ("check_in", ">=", datetime.combine(first, time()) - timedelta(days=2)),
                                                  ("check_in", "<=", datetime.combine(last, time()) + timedelta(days=2))], order="check_in")
        excuses = {(excuse.employee_id.id, excuse.date): excuse for excuse in
                   self.env["shift.excuse"].search([("employee_id", "in", self.ids), ("date", ">=", first), ("date", "<=", last)])}
        for person in self:
            mine, tz, days = clock.filtered(lambda item: item.employee_id == person), pytz.timezone(person.tz or self.env.user.tz or "UTC"), []
            shift = person.shift_id
            for step in range((last - first).days + 1):
                day = first + timedelta(days=step)
                row = {"date": day, "state": "off", "late": 0, "hours": 0, "in": False, "out": False, "excuse": False}
                days.append(row)
                if not shift or not shift._works_on(day) or (person.shift_from and day < person.shift_from):
                    continue
                start, end = shift._span(day, tz)
                came = mine.filtered(lambda item: start - EARLY <= item.check_in < end)
                excuse = excuses.get((person.id, day))
                row["excuse"] = excuse.reason if excuse else False
                if came:
                    minutes = int((came[0].check_in - start).total_seconds() // 60)
                    late = minutes if minutes > shift.grace else 0
                    row.update({"in": came[0].check_in, "out": came[-1].check_out or False, "late": 0 if excuse else late,
                                "hours": sum(((item.check_out or min(now, end)) - item.check_in).total_seconds() / 3600 for item in came if item.check_out or now > item.check_in),
                                "state": "excused" if excuse and late else "late" if late else "ok"})
                elif excuse:
                    row["state"] = "excused"
                elif now < start + timedelta(minutes=shift.grace):
                    row["state"] = "later"
                else:
                    row["state"] = "absent"
            out[person] = days
        return out


class ShiftExcuse(models.Model):
    _name = "shift.excuse"
    _description = "Excuse"
    _order = "date desc"

    employee_id = fields.Many2one("hr.employee", required=True, ondelete="cascade", index=True)
    company_id = fields.Many2one(related="employee_id.company_id", store=True)
    date = fields.Date(required=True, default=fields.Date.context_today)
    reason = fields.Char(required=True)

    _sql_constraints = [("one_a_day", "unique(employee_id, date)", "This day already has an excuse.")]

    def _check_month_open(self):
        for excuse in self:
            if self.env["shift.sheet"].sudo().search_count([("month", "=", excuse.date.replace(day=1)), ("company_id", "=", excuse.company_id.id), ("state", "=", "closed")]):
                raise UserError(_("The sheet of this month is closed, so its excuses cannot change."))

    @api.constrains("reason")
    def _check_reason(self):
        if any(not (excuse.reason or "").strip() for excuse in self):
            raise ValidationError(_("Write the reason of the excuse."))

    @api.model_create_multi
    def create(self, vals_list):
        excuses = super().create(vals_list)
        excuses._check_month_open()
        return excuses

    def write(self, vals):
        self._check_month_open()
        res = super().write(vals)
        self._check_month_open()
        return res

    @api.ondelete(at_uninstall=False)
    def _unlink_open_month(self):
        self._check_month_open()
