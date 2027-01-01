from dateutil.relativedelta import relativedelta

from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError


class RentContract(models.Model):
    _name = "rent.contract"
    _description = "Rent Contract"
    _inherit = ["mail.thread", "mail.activity.mixin"]
    _order = "date_start desc, id desc"

    name = fields.Char(default="/", readonly=True, copy=False)
    unit_id = fields.Many2one("rent.unit", required=True, tracking=True)
    tenant_id = fields.Many2one("res.partner", required=True, tracking=True)
    company_id = fields.Many2one(related="unit_id.company_id", store=True)
    currency_id = fields.Many2one(related="company_id.currency_id")
    date_start = fields.Date(string="Starts", required=True, tracking=True)
    years = fields.Integer(default=3, required=True)
    date_end = fields.Date(string="Ends", compute="_compute_date_end", store=True)
    rent = fields.Monetary(string="First Year Rent", required=True, tracking=True, help="Per month.")
    increase = fields.Float(string="Yearly Increase %", default=10)
    current_rent = fields.Monetary(compute="_compute_current_rent", string="Rent Today")
    deposit = fields.Monetary()
    state = fields.Selection([("draft", "New"), ("running", "Running"), ("ended", "Ended")],
                             default="draft", required=True, tracking=True, copy=False)
    due_ids = fields.One2many("rent.due", "contract_id", string="Dues", readonly=True)
    unpaid = fields.Monetary(compute="_compute_unpaid", string="Late Rent")

    _sql_constraints = [
        ("rent_positive", "CHECK(rent > 0)", "The rent must be more than zero."),
        ("years_range", "CHECK(years BETWEEN 1 AND 59)", "Choose between 1 and 59 years."),
        ("increase_range", "CHECK(increase >= 0 AND increase <= 100)", "The yearly increase is between 0 and 100%."),
    ]

    @api.depends("date_start", "years")
    def _compute_date_end(self):
        for contract in self:
            contract.date_end = contract.date_start and contract.date_start + relativedelta(years=contract.years, days=-1)

    def _rent_on(self, day):
        """The increase is compound: every year adds to the rent of the year before it."""
        self.ensure_one()
        passed = relativedelta(day, self.date_start).years if day > self.date_start else 0
        return self.currency_id.round(self.rent * (1 + self.increase / 100) ** passed)

    @api.depends("rent", "increase", "date_start", "date_end")
    def _compute_current_rent(self):
        today = fields.Date.context_today(self)
        for contract in self:
            if contract.date_start and contract.date_end:
                contract.current_rent = contract._rent_on(min(max(today, contract.date_start), contract.date_end))
            else:
                contract.current_rent = contract.rent

    @api.depends("due_ids.invoice_id.amount_residual", "due_ids.date")
    def _compute_unpaid(self):
        for contract in self:
            contract.unpaid = sum(contract.due_ids.filtered(lambda due: due.status == "late").mapped("residual"))

    @api.constrains("unit_id", "date_start", "years", "state")
    def _check_overlap(self):
        for contract in self.filtered(lambda c: c.state == "running"):
            other = self.search([
                ("id", "!=", contract.id), ("unit_id", "=", contract.unit_id.id), ("state", "=", "running"),
                ("date_start", "<=", contract.date_end), ("date_end", ">=", contract.date_start),
            ], limit=1)
            if other:
                raise ValidationError(_("%(unit)s is rented to %(tenant)s until %(date)s.", unit=contract.unit_id.display_name,
                                        tenant=other.tenant_id.name, date=fields.Date.to_string(other.date_end)))

    @api.model_create_multi
    def create(self, vals_list):
        if not self.env.su and any(vals.get("state", "draft") != "draft" for vals in vals_list):
            raise UserError(_("Use the buttons to start or end a contract."))
        return super().create(vals_list)

    def write(self, vals):
        if "state" in vals and not self.env.su:
            raise UserError(_("Use the buttons to start or end a contract."))
        if {"unit_id", "tenant_id", "date_start", "years", "rent", "increase"} & set(vals) and any(
                contract.state != "draft" for contract in self):
            raise UserError(_("A running contract cannot change its terms. End it and write a new one."))
        return super().write(vals)

    @api.ondelete(at_uninstall=False)
    def _unlink_only_new(self):
        if any(contract.state != "draft" for contract in self):
            raise UserError(_("Only a contract that did not start can be deleted."))

    def action_start(self):
        for contract in self:
            if contract.state != "draft":
                raise UserError(_("This contract already started."))
            if contract.name == "/":
                contract.name = self.env["ir.sequence"].next_by_code("rent.contract") or "/"
            dates = [contract.date_start + relativedelta(months=month) for month in range(contract.years * 12)]
            self.env["rent.due"].create([
                {"contract_id": contract.id, "date": day, "amount": contract._rent_on(day)} for day in dates])
            contract.sudo().state = "running"

    def action_end(self):
        """Dues that were not invoiced yet disappear; what was invoiced stays owed."""
        today = fields.Date.context_today(self)
        for contract in self:
            if contract.state != "running":
                raise UserError(_("This contract is not running."))
            contract.due_ids.filtered(lambda due: not due.invoice_id and due.date > today).unlink()
            contract.sudo().state = "ended"

    def action_view_invoices(self):
        self.ensure_one()
        return {"type": "ir.actions.act_window", "name": _("Rent Invoices"), "res_model": "account.move",
                "view_mode": "list,form", "domain": [("id", "in", self.due_ids.invoice_id.ids)]}
