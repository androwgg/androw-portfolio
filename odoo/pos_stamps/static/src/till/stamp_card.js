import { Component, onWillStart, useState } from "@odoo/owl";
import { Dialog } from "@web/core/dialog/dialog";
import { _t } from "@web/core/l10n/translation";
import { patch } from "@web/core/utils/patch";
import { usePos } from "@point_of_sale/app/store/pos_hook";
import { PosOrder } from "@point_of_sale/app/models/pos_order";
import { PosOrderline } from "@point_of_sale/app/models/pos_order_line";
import { ControlButtons } from "@point_of_sale/app/screens/product_screen/control_buttons/control_buttons";

patch(PosOrderline.prototype, {
    // a free cup stays on its own line, so it is never mixed with a paid one
    can_be_merged_with(line) {
        return !this.is_stamp_reward && !line.is_stamp_reward && super.can_be_merged_with(line);
    },
    set_quantity(quantity, keep_price) {
        if (this.is_stamp_reward && parseFloat(quantity) > 1) {
            return { title: _t("Free cup"), body: _t("Every free cup needs its own full card.") };
        }
        return super.set_quantity(quantity, keep_price);
    },
    getDisplayClasses() {
        return { ...super.getDisplayClasses(), "stamp-reward": this.is_stamp_reward };
    },
});

patch(PosOrder.prototype, {
    /** The customer's card with this order already on it. */
    get stampCard() {
        const needed = this.config.stamps_needed;
        const partner = this.get_partner();
        if (!needed || !partner) {
            return null;
        }
        const lines = this.lines.filter((line) => line.product_id.gives_stamp);
        const free = lines.filter((line) => line.is_stamp_reward).reduce((sum, line) => sum + line.qty, 0);
        const paid = lines.filter((line) => !line.is_stamp_reward).reduce((sum, line) => sum + line.qty, 0);
        const saved = partner.stamp_balance - free * needed;
        return { needed, paid, saved, ready: Math.max(0, Math.floor(saved / needed)) };
    },
    /** Turn one cup that is already in the order into a free one. Returns false when there is none. */
    useStampReward() {
        const card = this.stampCard;
        const line = this.lines.find((l) => l.product_id.gives_stamp && !l.is_stamp_reward && l.qty >= 1);
        if (!card?.ready || !line) {
            return false;
        }
        if (line.qty === 1) {
            line.update({ is_stamp_reward: true });
            line.set_discount(100);
            return true;
        }
        // split the line the way Odoo's own "split bill" does
        const data = line.serialize();
        delete data.uuid;
        line.set_quantity(line.qty - 1, true);
        this.models["pos.order.line"].create(
            { ...data, qty: 1, order_id: this.id, is_stamp_reward: true },
            false,
            true
        ).set_discount(100);
        return true;
    },
});

export class StampCardPopup extends Component {
    static template = "pos_stamps.StampCardPopup";
    static components = { Dialog };
    static props = { order: Object, close: Function };

    setup() {
        this.pos = usePos();
        this.state = useState({ offline: false, empty: false });
        onWillStart(async () => {
            // another till may have stamped this card a minute ago
            const partner = this.props.order.get_partner();
            try {
                const [fresh] = await this.pos.data.silentCall("res.partner", "read", [[partner.id], ["stamp_balance"]]);
                partner.stamp_balance = fresh.stamp_balance;
            } catch {
                this.state.offline = true;
            }
        });
    }
    get card() {
        return this.props.order.stampCard;
    }
    get dots() {
        const { needed, saved, paid } = this.card;
        const shown = saved >= needed ? needed : Math.max(0, saved);
        return Array.from({ length: needed }, (_, i) => (i < shown ? "full" : i < shown + paid ? "new" : "empty"));
    }
    useReward() {
        if (this.props.order.useStampReward()) {
            this.props.close();
        } else {
            this.state.empty = true;
        }
    }
}

patch(ControlButtons.prototype, {
    openStampCard() {
        this.dialog.add(StampCardPopup, { order: this.currentOrder });
    },
});
