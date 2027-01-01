from odoo import _, api, fields, models


class PosOrderLine(models.Model):
    _inherit = "pos.order.line"

    is_stamp_reward = fields.Boolean(string="Free From the Stamp Card", readonly=True)

    @api.model
    def _load_pos_data_fields(self, config_id):
        return super()._load_pos_data_fields(config_id) + ["is_stamp_reward"]


class PosOrder(models.Model):
    _inherit = "pos.order"

    def action_pos_order_paid(self):
        res = super().action_pos_order_paid()
        self._stamp_card()
        return res

    def _stamp_card(self):
        """Count the stamps on the server from the saved lines; what the till shows is only a preview.

        A refund has negative quantities, so it takes its stamps back (or gives the spent ones back) by itself.
        """
        Move = self.env["stamp.move"].sudo()
        for order in self:
            needed = order.config_id.stamps_needed
            if not order.partner_id or not needed or Move.search_count([("order_id", "=", order.id)], limit=1):
                continue
            lines = order.lines.filtered("product_id.gives_stamp")
            free = lines.filtered(lambda line: line.is_stamp_reward or line.refunded_orderline_id.is_stamp_reward)
            earned = int(sum((lines - free).filtered("price_subtotal").mapped("qty")))
            spent = int(sum(free.mapped("qty"))) * needed
            Move.create([
                {"partner_id": order.partner_id.id, "order_id": order.id, "kind": kind, "quantity": quantity}
                for kind, quantity in (("earn", earned), ("spend", -spent)) if quantity
            ])
            # a till that was offline may give a cup the card no longer covers: the money is taken, so the sale
            # stays, but the manager sees it
            if spent and order.partner_id.stamp_balance < 0:
                order.message_post(body=_("This free cup was not covered by the customer's stamps."))
