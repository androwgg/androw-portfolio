from odoo import _, api, fields, models
from odoo.exceptions import UserError


class SaleOrder(models.Model):
    _inherit = "sale.order"

    installment_ids = fields.One2many("sale.installment", "order_id", string="Installments", copy=False)
    installment_count = fields.Integer(compute="_compute_installments")
    installment_due = fields.Monetary(compute="_compute_installments", string="Still to Collect")
    installment_late = fields.Boolean(compute="_compute_installments")

    @api.depends("installment_ids.residual", "installment_ids.due_date")
    def _compute_installments(self):
        for order in self:
            order.installment_count = len(order.installment_ids)
            order.installment_due = sum(order.installment_ids.mapped("residual"))
            order.installment_late = any(line.days_late for line in order.installment_ids)

    def action_plan_installments(self):
        self.ensure_one()
        if self.state != "sale":
            raise UserError(_("Confirm the order first, then split it into installments."))
        return {
            "type": "ir.actions.act_window",
            "name": _("Split into Installments"),
            "res_model": "sale.installment.plan",
            "view_mode": "form",
            "target": "new",
            "context": {"default_order_id": self.id},
        }

    def action_view_installments(self):
        self.ensure_one()
        action = self.env["ir.actions.act_window"]._for_xml_id("sale_installments.installment_action")
        return {**action, "domain": [("order_id", "=", self.id)], "context": {}}

    def _action_cancel(self):
        if any(line.paid for line in self.installment_ids):
            raise UserError(_("Money was already collected on this order. Return it before you cancel."))
        self.installment_ids.unlink()
        return super()._action_cancel()
