from odoo import api, fields, models


class ProductTemplate(models.Model):
    _inherit = "product.template"

    gives_stamp = fields.Boolean(string="Gives a Stamp", help="Every paid unit adds one stamp to the customer's card.")


class ProductProduct(models.Model):
    _inherit = "product.product"

    @api.model
    def _load_pos_data_fields(self, config_id):
        return super()._load_pos_data_fields(config_id) + ["gives_stamp"]
