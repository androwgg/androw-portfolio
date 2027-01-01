from odoo import _, api, fields, models


class ClinicAppointment(models.Model):
    _inherit = "clinic.appointment"

    @api.model
    def desk_data(self):
        today = fields.Date.context_today(self)
        visits = self.search(self._day_domain(today), order="start")
        state = dict(self._fields["state"]._description_selection(self.env))

        def clock(moment):
            local = fields.Datetime.context_timestamp(self, moment)
            return local.hour * 60 + local.minute
        doctors = []
        for doctor in self.env["clinic.doctor"].search([]):
            mine = visits.filtered(lambda visit: visit.doctor_id == doctor)
            doctors.append({
                "id": doctor.id, "name": doctor.name, "specialty": doctor.specialty or "",
                "visits": [{"id": visit.id, "name": visit.patient_id.name, "phone": visit.phone or "", "number": visit.number, "time": visit.start_time,
                            "from": clock(visit.start), "minutes": visit.minutes, "state": visit.state, "state_name": state[visit.state],
                            "reason": visit.reason or ""} for visit in mine],
            })
        return {"today": fields.Date.to_string(today), "now": clock(fields.Datetime.now()), "doctors": doctors}


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("clinic.appointment"):
            visits = self.env["clinic.appointment"]
            count = visits.search_count([*visits._day_domain(fields.Date.context_today(self)), ("state", "=", "waiting")])
            tiles.append({"menu": "clinic_queue.menu_root", "value": count, "label": _("patients in the waiting room"), "alert": False})
        return tiles
