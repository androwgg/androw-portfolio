from odoo import fields, models


class ShopBranch(models.Model):
    _name = "shop.branch"
    _description = "Shop Branch"
    _order = "name"

    name = fields.Char(required=True, translate=True)
    active = fields.Boolean(default=True)
    company_id = fields.Many2one("res.company", required=True, default=lambda self: self.env.company)
    currency_id = fields.Many2one(related="company_id.currency_id")
    user_ids = fields.Many2many("res.users", string="Cashiers", help="Only these users see this branch.")
    default_float = fields.Monetary(string="Opening Float", help="Cash left in the drawer every morning.")
    tolerance = fields.Monetary(
        help="A difference up to this amount needs no explanation.",
    )

    _sql_constraints = [
        ("name_company_uniq", "unique(name, company_id)", "This branch already exists."),
        ("amounts_positive", "CHECK(default_float >= 0 AND tolerance >= 0)", "Amounts cannot be negative."),
    ]
