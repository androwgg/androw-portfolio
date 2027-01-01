import re

from odoo import _, api, fields, models


class GarageJob(models.Model):
    _inherit = "garage.job"

    @api.model
    def desk_data(self):
        jobs = self.search([("state", "!=", "out")])
        state = dict(self._fields["state"]._description_selection(self.env))

        def brief(job):
            local = job.promised and fields.Datetime.context_timestamp(self, job.promised)
            return {"id": job.id, "name": job.name, "car": job.car_id.model, "plate": job.car_id.plate, "owner": job.owner_id.name, "phone": job.phone or "",
                    "color": job.car_id.color if re.fullmatch(r"#[0-9a-fA-F]{6}", job.car_id.color or "") else "#9fb4bf",
                    "state": job.state, "state_name": state[job.state], "total": job.total if job.state in ("working", "ready") else job.asked_total,
                    "marks": len(job.marks or []), "done": len(job.line_ids.filtered(lambda line: line.answer == "yes")), "lines": len(job.line_ids),
                    "promised": local.strftime("%H:%M") if local else "", "day": fields.Date.to_string(local.date()) if local else "",
                    "late": bool(job.promised and job.promised < fields.Datetime.now() and job.state != "ready")}
        bays = self.env["garage.bay"].search([])
        on = {job.bay_id.id: job for job in jobs if job.bay_id and job.state != "ready"}
        return {
            "bays": [{"id": bay.id, "name": bay.name, "job": brief(on[bay.id]) if bay.id in on else False} for bay in bays],
            "yard": [brief(job) for job in jobs if job not in on.values()],
            "counts": {key: len(jobs.filtered(lambda job: job.state == key)) for key in state if key != "out"},
            "value": sum(job.total for job in jobs if job.state in ("working", "ready")),
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("garage.job"):
            count = self.env["garage.job"].search_count([("state", "!=", "out")])
            tiles.append({"menu": "garage_jobs.menu_root", "value": count, "label": _("cars in the garage"), "alert": False})
        return tiles
