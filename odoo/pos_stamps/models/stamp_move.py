from odoo import fields, models


class StampMove(models.Model):
    """Stamps are a ledger: the balance is always the sum of the moves, so it can be checked and never drifts."""

    _name = "stamp.move"
    _description = "Stamp Card Move"
    _order = "id desc"

    partner_id = fields.Many2one("res.partner", string="Customer", required=True, index=True, ondelete="cascade")
    order_id = fields.Many2one("pos.order", index=True, readonly=True, ondelete="cascade")
    kind = fields.Selection([("earn", "Cups bought"), ("spend", "Free cups"), ("manual", "Correction")], required=True, default="manual")
    quantity = fields.Integer(required=True)
    note = fields.Char()
    user_id = fields.Many2one("res.users", default=lambda self: self.env.user, readonly=True)

    _sql_constraints = [
        ("quantity_not_zero", "CHECK(quantity <> 0)", "A move cannot be zero."),
        # the till may send the same order twice after a network drop; it is stamped once
        ("order_kind_uniq", "unique(order_id, kind)", "This order was already stamped."),
    ]
