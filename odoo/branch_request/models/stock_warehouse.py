from odoo import _, api, fields, models
from odoo.exceptions import ValidationError


class StockWarehouse(models.Model):
    _inherit = "stock.warehouse"

    supply_warehouse_id = fields.Many2one(
        "stock.warehouse", string="Supplied By", domain="[('id', '!=', id), ('company_id', '=', company_id)]",
        help="The warehouse this branch asks for goods.",
    )

    @api.constrains("supply_warehouse_id")
    def _check_supply_warehouse(self):
        for warehouse in self:
            if warehouse.supply_warehouse_id == warehouse:
                raise ValidationError(_("A branch cannot supply itself."))
