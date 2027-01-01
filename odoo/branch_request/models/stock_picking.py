from odoo import fields, models


class StockPicking(models.Model):
    _inherit = "stock.picking"

    branch_request_ids = fields.One2many("branch.request", "picking_id", string="Branch Requests")
