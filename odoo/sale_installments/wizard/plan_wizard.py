from dateutil.relativedelta import relativedelta

from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError


class SaleInstallmentPlan(models.TransientModel):
    _name = "sale.installment.plan"
    _description = "Split an Order into Installments"

    order_id = fields.Many2one("sale.order", required=True, readonly=True)
    currency_id = fields.Many2one(related="order_id.currency_id")
    amount_total = fields.Monetary(related="order_id.amount_total")
    down_payment = fields.Monetary(help="Collected today, when you create the plan.")
    months = fields.Integer(string="Number of Installments", default=6, required=True)
    first_date = fields.Date(required=True, default=lambda self: fields.Date.add(fields.Date.context_today(self), months=1))
    monthly = fields.Monetary(compute="_compute_monthly")
    last = fields.Monetary(compute="_compute_monthly", string="Last Installment")

    @api.constrains("months", "down_payment")
    def _check_plan(self):
        for plan in self:
            if not 1 <= plan.months <= 60:
                raise ValidationError(_("Choose between 1 and 60 installments."))
            if plan.down_payment < 0 or plan.currency_id.compare_amounts(plan.down_payment, plan.amount_total) >= 0:
                raise ValidationError(_("The down payment must be less than the order total."))

    def _split(self):
        """Equal whole-pound installments; the last one takes what is left, so the sum is always exact."""
        self.ensure_one()
        rest = self.amount_total - self.down_payment
        if self.months < 1 or rest <= 0:
            return []
        base = rest // self.months
        if base < 1:
            base = self.currency_id.round(rest / self.months)
        return [base] * (self.months - 1) + [self.currency_id.round(rest - base * (self.months - 1))]

    @api.depends("down_payment", "months", "order_id")
    def _compute_monthly(self):
        for plan in self:
            amounts = plan._split()
            plan.monthly = amounts[0] if amounts else 0
            plan.last = amounts[-1] if amounts else 0

    def action_create_plan(self):
        self.ensure_one()
        order = self.order_id
        if any(line.paid for line in order.installment_ids):
            raise UserError(_("Money was already collected on the current plan, so it cannot be replaced."))
        order.installment_ids.unlink()
        vals = []
        if self.down_payment:
            vals.append({"order_id": order.id, "sequence": 0, "due_date": fields.Date.context_today(self),
                         "amount": self.down_payment})
        for number, amount in enumerate(self._split(), start=1):
            vals.append({"order_id": order.id, "sequence": number, "amount": amount,
                         "due_date": self.first_date + relativedelta(months=number - 1)})
        lines = self.env["sale.installment"].create(vals)
        if self.down_payment:
            lines[0].action_collect()
        return order.action_view_installments()
