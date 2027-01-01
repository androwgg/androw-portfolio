from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError


class SaleInstallment(models.Model):
    _name = "sale.installment"
    _description = "Sale Installment"
    _inherit = ["mail.thread", "mail.activity.mixin"]
    _order = "due_date, id"

    order_id = fields.Many2one("sale.order", required=True, ondelete="cascade", index=True)
    partner_id = fields.Many2one(related="order_id.partner_id", store=True, string="Customer")
    phone = fields.Char(related="partner_id.phone")
    user_id = fields.Many2one(related="order_id.user_id", store=True, string="Salesperson")
    company_id = fields.Many2one(related="order_id.company_id", store=True)
    currency_id = fields.Many2one(related="order_id.currency_id", store=True)
    sequence = fields.Integer(string="No.", readonly=True)
    due_date = fields.Date(required=True, index=True, tracking=True)
    amount = fields.Monetary(required=True)
    paid = fields.Monetary(readonly=True, copy=False, tracking=True)
    residual = fields.Monetary(compute="_compute_residual", store=True, string="Still Due")
    paid_date = fields.Date(readonly=True, copy=False)
    days_late = fields.Integer(compute="_compute_days_late", search="_search_days_late")
    status = fields.Selection(
        [("paid", "Paid"), ("late", "Late"), ("due", "Due this week"), ("later", "Later")],
        compute="_compute_days_late",
    )

    _sql_constraints = [
        ("amount_positive", "CHECK(amount > 0)", "An installment must be more than zero."),
        ("paid_range", "CHECK(paid IS NULL OR (paid >= 0 AND paid <= amount))", "You cannot collect more than the installment."),
    ]

    @api.depends("sequence", "order_id.name")
    def _compute_display_name(self):
        for line in self:
            line.display_name = f"{line.order_id.name} / {line.sequence}"

    @api.model_create_multi
    def create(self, vals_list):
        self._check_money(*vals_list)
        return super().create(vals_list)

    def write(self, vals):
        self._check_money(vals)
        return super().write(vals)

    def _check_money(self, *vals_list):
        """What was collected is never typed in, not even through the API: it only comes from collecting."""
        if not self.env.su and any({"paid", "paid_date"} & set(vals) for vals in vals_list):
            raise UserError(_("Use “Collect” to register money."))

    @api.depends("amount", "paid")
    def _compute_residual(self):
        for line in self:
            line.residual = line.amount - line.paid

    # not stored on purpose: "late" depends on today, so a stored value would be wrong tomorrow
    @api.depends("due_date", "residual")
    @api.depends_context("uid", "tz")
    def _compute_days_late(self):
        today = fields.Date.context_today(self)
        for line in self:
            days = (today - line.due_date).days if line.due_date else 0
            line.days_late = max(days, 0) if line.residual else 0
            if not line.residual:
                line.status = "paid"
            elif days > 0:
                line.status = "late"
            else:
                line.status = "due" if days >= -7 else "later"

    def _search_days_late(self, operator, value):
        if operator not in (">", ">=") or not isinstance(value, int) or value < 0 or (operator == ">=" and value == 0):
            raise UserError(_("Search late installments with “more than” a number of days."))
        days = value + 1 if operator == ">" else value
        limit = fields.Date.subtract(fields.Date.context_today(self), days=days)
        return [("residual", ">", 0), ("due_date", "<=", limit)]

    @api.constrains("amount", "order_id")
    def _check_plan_total(self):
        for order in self.order_id:
            total = sum(order.installment_ids.mapped("amount"))
            if order.currency_id.compare_amounts(total, order.amount_total) > 0:
                raise ValidationError(_("The installments of %s are more than the order itself.", order.name))

    def action_collect(self):
        """Collect everything that is still due on the selected installments."""
        for line in self:
            if not line.residual:
                raise UserError(_("%s is already paid.", line.display_name))
            line._collect(line.residual)

    def _collect(self, amount):
        self.ensure_one()
        if self.currency_id.compare_amounts(amount, 0) <= 0:
            raise UserError(_("Enter the amount you collected."))
        if self.currency_id.compare_amounts(amount, self.residual) > 0:
            raise UserError(_("You cannot collect more than the installment."))
        self.sudo().paid += amount
        if self.currency_id.is_zero(self.residual):
            self.sudo().paid_date = fields.Date.context_today(self)
            self.activity_ids.action_feedback(_("Collected"))
        self.order_id.message_post(body=_("Installment %(number)s: collected %(amount)s, still due %(left)s.",
                                          number=self.sequence, amount=self.currency_id.format(amount),
                                          left=self.currency_id.format(self.residual)))

    @api.model
    def _cron_remind(self):
        """One call task per late installment, for the salesperson of the order."""
        todo = self.env.ref("mail.mail_activity_data_call")
        for line in self.search([("days_late", ">", 0), ("order_id.state", "=", "sale")]):
            if line.activity_ids.filtered(lambda a: a.activity_type_id == todo):
                continue
            line.activity_schedule(
                "mail.mail_activity_data_call",
                summary=_("%(customer)s is %(days)s days late", customer=line.partner_id.name, days=line.days_late),
                user_id=(line.user_id or self.env.user).id,
            )
