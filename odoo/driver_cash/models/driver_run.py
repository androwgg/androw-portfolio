import secrets

from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError


class DeliveryDriver(models.Model):
    _name = "delivery.driver"
    _description = "Driver"
    _order = "name"

    name = fields.Char(required=True, translate=True)
    phone = fields.Char()
    active = fields.Boolean(default=True)
    company_id = fields.Many2one("res.company", required=True, default=lambda self: self.env.company)
    currency_id = fields.Many2one(related="company_id.currency_id")
    cash_limit = fields.Monetary(default=5000, help="Above this, the driver should come back and hand over the cash.")
    token = fields.Char(default=lambda self: secrets.token_urlsafe(18), copy=False, readonly=True, groups="driver_cash.group_user")
    run_ids = fields.One2many("delivery.run", "driver_id")
    balance = fields.Monetary(compute="_compute_balance", help="What the driver still owes from closed runs. Negative means the driver is owed.")

    _sql_constraints = [("token_uniq", "unique(token)", "This link is already in use."),
                        ("limit_positive", "CHECK(cash_limit >= 0)", "The limit cannot be negative.")]

    @api.depends("run_ids.state", "run_ids.difference")
    def _compute_balance(self):
        for driver in self:
            driver.balance = -sum(driver.run_ids.filtered(lambda run: run.state == "settled").mapped("difference"))

    def action_new_link(self):
        """For a lost phone: the old page stops working at once."""
        if not self.env.user.has_group("driver_cash.group_manager"):
            raise UserError(_("Only a manager can change a driver's link."))
        for driver in self:
            driver.token = secrets.token_urlsafe(18)

    def action_open_page(self):
        self.ensure_one()
        return {"type": "ir.actions.act_url", "url": f"/driver/{self.token}", "target": "new"}


class DeliveryRun(models.Model):
    _name = "delivery.run"
    _description = "Delivery Run"
    _inherit = ["mail.thread"]
    _order = "date desc, id desc"

    name = fields.Char(default="/", readonly=True, copy=False)
    driver_id = fields.Many2one("delivery.driver", required=True, tracking=True)
    company_id = fields.Many2one(related="driver_id.company_id", store=True)
    currency_id = fields.Many2one(related="company_id.currency_id")
    date = fields.Date(required=True, default=fields.Date.context_today)
    parcel_ids = fields.One2many("delivery.parcel", "run_id", string="Orders")
    state = fields.Selection([("out", "On the road"), ("settled", "Money handed over")], default="out", required=True, tracking=True, copy=False)
    cash_due = fields.Monetary(compute="_compute_cash", store=True, string="Cash to Hand Over")
    cash_in = fields.Monetary(string="Cash Received", copy=False)
    difference = fields.Monetary(compute="_compute_cash", store=True)
    reason = fields.Char(string="Why is there a difference?", copy=False)
    open_count = fields.Integer(compute="_compute_cash", store=True, string="Still to Deliver")
    settled_by_id = fields.Many2one("res.users", readonly=True, copy=False)

    _sql_constraints = [("cash_positive", "CHECK(cash_in IS NULL OR cash_in >= 0)", "The cash cannot be negative.")]

    @api.depends("parcel_ids.state", "parcel_ids.amount", "parcel_ids.by_card", "cash_in")
    def _compute_cash(self):
        for run in self:
            paid = run.parcel_ids.filtered(lambda parcel: parcel.state == "delivered" and not parcel.by_card)
            run.cash_due = sum(paid.mapped("amount"))
            run.difference = run.cash_in - run.cash_due
            run.open_count = len(run.parcel_ids.filtered(lambda parcel: parcel.state == "out"))

    @api.constrains("driver_id", "state")
    def _check_one_run(self):
        for run in self.filtered(lambda run: run.state == "out"):
            if self.search_count([("driver_id", "=", run.driver_id.id), ("state", "=", "out"), ("id", "!=", run.id)]):
                raise ValidationError(_("%s already has an open run. Settle it first.", run.driver_id.name))

    @api.model_create_multi
    def create(self, vals_list):
        for vals in vals_list:
            if {"state", "settled_by_id"} & set(vals) and not self.env.su:
                raise UserError(_("Use “Settle” to close a run."))
            if vals.get("name", "/") == "/":
                vals["name"] = self.env["ir.sequence"].next_by_code("delivery.run") or "/"
        return super().create(vals_list)

    def write(self, vals):
        if not self.env.su:
            if {"state", "settled_by_id"} & set(vals):
                raise UserError(_("Use “Settle” to close a run."))
            if {"driver_id", "date", "cash_in", "reason", "parcel_ids"} & set(vals) and any(run.state == "settled" for run in self):
                raise UserError(_("The money of this run was already handed over."))
        return super().write(vals)

    def action_settle(self):
        for run in self:
            if run.state == "settled":
                raise UserError(_("The money of this run was already handed over."))
            if run.open_count:
                raise UserError(_("%s orders have no result yet. Mark each one before you take the money.", run.open_count))
            if not run.currency_id.is_zero(run.difference) and not (run.reason or "").strip():
                raise UserError(_("The cash is off by %s. Write the reason.", run.currency_id.format(run.difference)))
            run.sudo().write({"state": "settled", "settled_by_id": self.env.user.id})

    def action_settle_exact(self):
        """The usual case: the driver hands over exactly what is due."""
        for run in self:
            run.cash_in = run.cash_due
        self.action_settle()


class DeliveryParcel(models.Model):
    _name = "delivery.parcel"
    _description = "Order to Deliver"
    _order = "sequence, id"

    run_id = fields.Many2one("delivery.run", required=True, ondelete="cascade", index=True)
    currency_id = fields.Many2one(related="run_id.currency_id")
    sequence = fields.Integer(default=10)
    reference = fields.Char(string="Order")
    customer = fields.Char(required=True)
    phone = fields.Char()
    area = fields.Char()
    address = fields.Char()
    amount = fields.Monetary(required=True, string="To Collect")
    by_card = fields.Boolean(string="Already Paid", help="Paid online, so the driver collects nothing.")
    state = fields.Selection([("out", "With the driver"), ("delivered", "Delivered"), ("returned", "Returned"), ("later", "Another day")], default="out", required=True)
    note = fields.Char(string="What Happened")
    done_at = fields.Datetime(readonly=True)

    _sql_constraints = [("amount_positive", "CHECK(amount >= 0)", "The amount cannot be negative.")]

    def _check_open(self):
        if not self.env.su and any(parcel.run_id.state == "settled" for parcel in self):
            raise UserError(_("The money of this run was already handed over."))

    @api.model_create_multi
    def create(self, vals_list):
        parcels = super().create(vals_list)
        parcels._check_open()
        return parcels

    def write(self, vals):
        self._check_open()
        if "state" in vals:
            vals = {**vals, "done_at": fields.Datetime.now() if vals["state"] != "out" else False}
        return super().write(vals)

    @api.ondelete(at_uninstall=False)
    def _unlink_open(self):
        self._check_open()

    def _report(self, result, note):
        """What the driver says from the phone. A return needs a reason, so the shop knows what to fix."""
        self.ensure_one()
        if self.run_id.state != "out":
            raise UserError(_("The money of this run was already handed over."))
        if result not in ("delivered", "returned", "later"):
            raise UserError(_("Choose what happened."))
        note = (note or "").strip()[:120]
        if result == "returned" and not note:
            raise UserError(_("Write why the order came back."))
        self.write({"state": result, "note": note})
