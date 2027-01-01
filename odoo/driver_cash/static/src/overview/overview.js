import { registry } from "@web/core/registry";
import { DeskPage } from "@androw_desk/js/pieces";

/** One road for each driver: the stops are the orders, and the bag fills up as the cash comes in. */
export class DriverOverview extends DeskPage {
    static template = "driver_cash.Overview";
    source = ["delivery.run", "desk_data"];

    done(run) {
        return run.parcels.filter((parcel) => parcel.state !== "out").length;
    }
    at(run) {
        return (this.done(run) / run.parcels.length) * 100;
    }
    fill(run) {
        return Math.min(100, (run.due / (run.limit || 1)) * 100);
    }
}
registry.category("actions").add("driver_cash.overview", DriverOverview);
