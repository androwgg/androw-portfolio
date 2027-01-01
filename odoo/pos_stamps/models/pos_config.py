from odoo import fields, models


class PosConfig(models.Model):
    _inherit = "pos.config"

    stamps_needed = fields.Integer(default=10, help="Paid cups before one is free. 0 turns the stamp card off.")

    _sql_constraints = [("stamps_needed_range", "CHECK(stamps_needed BETWEEN 0 AND 50)", "Choose between 0 and 50 stamps.")]


class ResConfigSettings(models.TransientModel):
    _inherit = "res.config.settings"

    pos_stamps_needed = fields.Integer(related="pos_config_id.stamps_needed", readonly=False)
