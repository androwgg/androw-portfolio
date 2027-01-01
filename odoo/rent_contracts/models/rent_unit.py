from odoo import api, fields, models


class RentUnit(models.Model):
    _name = "rent.unit"
    _description = "Rental Unit"
    _order = "building, name"

    name = fields.Char(string="Unit", required=True)
    building = fields.Char(required=True)
    kind = fields.Selection([("home", "Apartment"), ("shop", "Shop"), ("office", "Office"), ("store", "Storage")],
                            default="home", required=True)
    area = fields.Float(string="Area (m²)")
    active = fields.Boolean(default=True)
    company_id = fields.Many2one("res.company", required=True, default=lambda self: self.env.company)
    contract_ids = fields.One2many("rent.contract", "unit_id")
    current_contract_id = fields.Many2one("rent.contract", compute="_compute_current")
    tenant_id = fields.Many2one("res.partner", compute="_compute_current")
    status = fields.Selection([("free", "Empty"), ("rented", "Rented"), ("ending", "Ending soon")], compute="_compute_current")

    _sql_constraints = [("name_uniq", "unique(building, name, company_id)", "This unit is already registered.")]

    @api.depends("building", "name")
    def _compute_display_name(self):
        for unit in self:
            unit.display_name = f"{unit.building} / {unit.name}"

    @api.depends("contract_ids.state", "contract_ids.date_start", "contract_ids.date_end")
    def _compute_current(self):
        today = fields.Date.context_today(self)
        soon = fields.Date.add(today, days=60)
        for unit in self:
            contract = unit.contract_ids.filtered(
                lambda c: c.state == "running" and c.date_start <= today <= c.date_end)[:1]
            unit.current_contract_id = contract
            unit.tenant_id = contract.tenant_id
            unit.status = "free" if not contract else "ending" if contract.date_end <= soon else "rented"
