from odoo import api, fields, models


class DeskHome(models.AbstractModel):
    """Every module adds its own tile here, so the home screen shows only the apps that are installed."""

    _name = "desk.home"
    _description = "Home Screen"

    @api.model
    def data(self):
        return {"name": self.env.user.name, "tiles": self._tiles(), "today": fields.Date.to_string(fields.Date.context_today(self))}

    @api.model
    def _tiles(self):
        """A list of {menu, value, label, alert}: menu is the xml id of the app's menu."""
        return []

    @api.model
    def _may_read(self, model):
        return self.env[model].has_access("read")
