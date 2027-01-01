from odoo import api, fields, models


class ResPartner(models.Model):
    _inherit = "res.partner"

    stamp_move_ids = fields.One2many("stamp.move", "partner_id", groups="point_of_sale.group_pos_user")
    stamp_balance = fields.Integer(compute="_compute_stamp_balance", compute_sudo=True, string="Stamps")

    @api.depends("stamp_move_ids.quantity")
    def _compute_stamp_balance(self):
        totals = dict(self.env["stamp.move"]._read_group([("partner_id", "in", self.ids)], ["partner_id"], ["quantity:sum"]))
        for partner in self:
            partner.stamp_balance = totals.get(partner._origin, 0)

    @api.model
    def _load_pos_data_fields(self, config_id):
        return super()._load_pos_data_fields(config_id) + ["stamp_balance"]
