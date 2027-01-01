from dateutil.relativedelta import relativedelta

from odoo import _, api, fields, models


class ShiftSheet(models.Model):
    _inherit = "shift.sheet"

    @api.model
    def desk_data(self, month=False):
        self.check_access("read")
        today = fields.Date.context_today(self)
        first = (fields.Date.to_date(month) or today).replace(day=1)
        last = first + relativedelta(months=1, days=-1)
        people = self.env["hr.employee"].search([("shift_id", "!=", False), ("company_id", "=", self.env.company.id)], order="shift_id, name")

        def minute(moment, day):
            """Minutes from the start of that day, so a night shift can pass 1440."""
            if not moment:
                return False
            local = fields.Datetime.context_timestamp(self, moment).replace(tzinfo=None)
            return int((local - fields.Datetime.to_datetime(day)).total_seconds() // 60)
        # the lanes follow the real day even while an older month is on the screen
        live = people._shift_days(today, today)
        rows = []
        for person, days in people._shift_days(first, last).items():
            shift, now = person.shift_id, live[person][0]
            rows.append({
                "id": person.id, "name": person.name, "shift": shift.name, "shift_id": shift.id,
                "days": [{"date": fields.Date.to_string(day["date"]), "state": day["state"] if day["date"] <= today else "off" if day["state"] == "off" else "later",
                          "late": day["late"], "excuse": day["excuse"] or ""} for day in days],
                "late": sum(day["late"] for day in days), "absent": sum(day["state"] == "absent" and day["date"] <= today for day in days),
                "today": {"state": now["state"], "late": now["late"], "from": int(shift.start * 60), "to": int((shift.start + shift.hours) * 60),
                          "in": minute(now["in"], today), "out": minute(now["out"], today), "excuse": now["excuse"] or ""},
            })
        return {"month": fields.Date.to_string(first), "today": fields.Date.to_string(today), "people": rows, "current": first == today.replace(day=1),
                "now": minute(fields.Datetime.now(), today)}


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("shift.sheet") and self._may_read("hr.attendance"):
            today = fields.Date.context_today(self)
            days = self.env["hr.employee"].search([("shift_id", "!=", False)])._shift_days(today, today)
            late = sum(day[0]["state"] in ("late", "absent") for day in days.values())
            tiles.append({"menu": "shift_clock.menu_root", "value": late, "label": _("late or absent today"), "alert": bool(late)})
        return tiles
