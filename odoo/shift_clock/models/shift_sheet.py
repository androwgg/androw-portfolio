from dateutil.relativedelta import relativedelta

from odoo import _, api, fields, models
from odoo.exceptions import UserError


class ShiftSheet(models.Model):
    _name = "shift.sheet"
    _description = "Month Sheet"
    _inherit = ["mail.thread"]
    _order = "month desc"

    month = fields.Date(required=True, default=lambda self: fields.Date.context_today(self).replace(day=1))
    company_id = fields.Many2one("res.company", required=True, default=lambda self: self.env.company)
    line_ids = fields.One2many("shift.sheet.line", "sheet_id", string="People", readonly=True)
    state = fields.Selection([("open", "Still open"), ("closed", "Closed")], default="open", required=True, tracking=True, copy=False)

    _sql_constraints = [("one_a_month", "unique(month, company_id)", "This month already has a sheet.")]

    @api.depends("month")
    def _compute_display_name(self):
        for sheet in self:
            sheet.display_name = sheet.month.strftime("%m / %Y") if sheet.month else ""

    @api.model_create_multi
    def create(self, vals_list):
        for vals in vals_list:
            if vals.get("month"):
                vals["month"] = fields.Date.to_date(vals["month"]).replace(day=1)
            if vals.get("state", "open") != "open" and not self.env.su:
                raise UserError(_("Use “Close the Month”."))
        sheets = super().create(vals_list)
        sheets.action_fill()
        return sheets

    def write(self, vals):
        if not self.env.su and {"state", "month", "company_id", "line_ids"} & set(vals):
            raise UserError(_("The sheet is filled from the clock. Add an excuse to change a day."))
        return super().write(vals)

    @api.ondelete(at_uninstall=False)
    def _unlink_open(self):
        if any(sheet.state == "closed" for sheet in self):
            raise UserError(_("A closed month cannot be deleted."))

    def action_fill(self):
        """Read the clock again. Every number on the sheet comes from here."""
        today = fields.Date.context_today(self)
        for sheet in self:
            if sheet.state == "closed":
                raise UserError(_("This month is closed."))
            people = self.env["hr.employee"].search([("shift_id", "!=", False), ("company_id", "=", sheet.company_id.id)])
            last = min(sheet.month + relativedelta(months=1, days=-1), max(today, sheet.month))
            lines = []
            for person, days in people._shift_days(sheet.month, last).items():
                count = {state: sum(day["state"] == state for day in days) for state in ("ok", "late", "absent", "excused")}
                lines.append({"employee_id": person.id, "came": count["ok"] + count["late"], "late_days": count["late"], "late_minutes": sum(day["late"] for day in days),
                              "absent": count["absent"], "excused": count["excused"], "hours": sum(day["hours"] for day in days)})
            sheet.sudo().write({"line_ids": [fields.Command.clear(), *(fields.Command.create(line) for line in lines)]})

    def action_close(self):
        today = fields.Date.context_today(self)
        for sheet in self:
            if sheet.month + relativedelta(months=1) > today:
                raise UserError(_("This month is not over yet."))
            opened = self.env["hr.attendance"].search_count([("check_out", "=", False), ("check_in", "<", sheet.month + relativedelta(months=1)),
                                                             ("check_in", ">=", sheet.month), ("employee_id.company_id", "=", sheet.company_id.id)])
            if opened:
                raise UserError(_("%s check-ins of this month have no check-out. Fix them first.", opened))
            sheet.action_fill()
            sheet.sudo().write({"state": "closed"})


class ShiftSheetLine(models.Model):
    _name = "shift.sheet.line"
    _description = "Month Sheet Line"
    _order = "absent desc, late_minutes desc"

    sheet_id = fields.Many2one("shift.sheet", required=True, ondelete="cascade", index=True)
    employee_id = fields.Many2one("hr.employee", required=True, ondelete="restrict")
    came = fields.Integer(string="Days Worked")
    late_days = fields.Integer(string="Late Days")
    late_minutes = fields.Integer(string="Late Minutes")
    absent = fields.Integer(string="Days Absent")
    excused = fields.Integer(string="Excused Days")
    hours = fields.Float()
