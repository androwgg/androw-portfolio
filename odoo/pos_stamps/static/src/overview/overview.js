import { registry } from "@web/core/registry";
import { DeskPage } from "@androw_desk/js/pieces";

/** The wall behind the till where the stamp cards hang, the full ones first. */
export class StampOverview extends DeskPage {
    static template = "pos_stamps.Overview";
    source = ["stamp.move", "desk_data"];

    setup() {
        super.setup();
        this.state.find = "";
    }
    get cards() {
        const word = this.state.find.trim();
        return this.state.d.cards.filter((card) => !word || card.name.includes(word) || card.phone.includes(word));
    }
    get circles() {
        return [...Array(this.state.d.needed).keys()];
    }
    /** a stamp is never pressed perfectly straight; the angle depends on the customer so it does not jump around */
    turn(card, index) {
        return ((card.id * 7 + index * 13) % 29) - 14;
    }
    ledger(card) {
        return this.action.doAction({ type: "ir.actions.act_window", name: card.name, res_model: "stamp.move", views: [[false, "list"]], domain: [["partner_id", "=", card.id]] });
    }
}
registry.category("actions").add("pos_stamps.overview", StampOverview);
