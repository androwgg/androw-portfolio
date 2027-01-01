import { registry } from "@web/core/registry";
import { DeskPage } from "@androw_desk/js/pieces";

/** The garage floor: every lift with its car, raised while it is being fixed. */
export class GarageOverview extends DeskPage {
    static template = "garage_jobs.Overview";
    source = ["garage.job", "desk_data"];

    next(job) {
        return { in: "action_ask", working: "action_ready", ready: "action_deliver" }[job.state];
    }
}
registry.category("actions").add("garage_jobs.overview", GarageOverview);
