import { Component, onWillStart, useState } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { user } from "@web/core/user";
import { useService } from "@web/core/utils/hooks";
import { standardActionServiceProps } from "@web/webclient/actions/action_service";

/** A screen that is filled by one server call: `model.method()` returns everything it shows. */
export class DeskPage extends Component {
    static template = "";
    static props = { ...standardActionServiceProps };
    static components = {};
    source = ["", "desk_data"];

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.notification = useService("notification");
        this.state = useState({ d: null });
        onWillStart(() => this.load());
    }
    async load(...args) {
        this.state.d = await this.orm.call(this.source[0], this.source[1], args);
    }
    /** run a button of a record, then read the page again */
    async press(model, ids, method) {
        const next = await this.orm.call(model, method, [ids]);
        if (next && next.type) {
            return this.action.doAction(next, { onClose: () => this.load() });
        }
        await this.load();
    }
    open(model, id) {
        return this.action.doAction({ type: "ir.actions.act_window", res_model: model, res_id: id, views: [[false, "form"]] });
    }
    go(xmlid, options) {
        return this.action.doAction(xmlid, options);
    }
    /** Latin digits everywhere, so a number reads the same on the screen, the printout and the phone */
    n(value, digits = 0) {
        return Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: digits });
    }
    signed(value, unit = "") {
        // isolated, so the sign stays on the left inside an Arabic line too
        return "\u2066" + (value > 0 ? "+" : value < 0 ? "−" : "") + this.n(Math.abs(value), 2) + unit + "\u2069";
    }
    day(iso, options = { weekday: "short", day: "numeric" }) {
        return new Date(iso + "T12:00:00").toLocaleDateString((user.lang || "en").split("-")[0] + "-EG-u-nu-latn", options);
    }
    first(name) {
        return (name || "?").replace(/^(د\.|أ\.)\s*/, "").slice(0, 1);
    }
    get rtl() {
        return document.documentElement.dir === "rtl" || document.querySelector(".o_rtl") !== null;
    }
}

export class Ring extends Component {
    static template = "androw_desk.Ring";
    static props = { parts: Array, size: { type: Number, optional: true }, thick: { type: Number, optional: true }, slots: { type: Object, optional: true }, label: { type: String, optional: true } };
    static defaultProps = { size: 168, thick: 15 };
    get arcs() {
        const r = (this.props.size - this.props.thick) / 2, length = 2 * Math.PI * r;
        const total = this.props.parts.reduce((sum, part) => sum + part.v, 0) || 1;
        let from = 0;
        return this.props.parts.filter((part) => part.v > 0).map((part) => {
            const share = part.v / total, arc = { r, c: part.c, dash: `${Math.max(share * length - 3, 1)} ${length}`, turn: from * 360 - 90 };
            from += share;
            return arc;
        });
    }
}

DeskPage.components = { Ring };
export const lateWord = (days) => (days === 1 ? _t("a day late") : _t("%s days late", days));
