import { Component, useState } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { standardFieldProps } from "@web/views/fields/standard_field_props";

/** The car from above. Press where the scratch is; press a mark again to take it away. */
export class CarMarks extends Component {
    static template = "garage_jobs.CarMarks";
    static props = { ...standardFieldProps };

    setup() {
        this.state = useState({ kind: "scratch" });
        this.kinds = [["scratch", _t("Scratch")], ["dent", _t("Dent")], ["broken", _t("Broken")]];
    }
    get marks() {
        return this.props.record.data[this.props.name] || [];
    }
    save(marks) {
        return this.props.record.update({ [this.props.name]: marks.length ? marks : false });
    }
    press(ev) {
        if (this.props.readonly) {
            return;
        }
        const box = ev.currentTarget.getBoundingClientRect();
        const part = (value, size) => Math.round((value / size) * 1000) / 10;
        this.save([...this.marks, { x: part(ev.clientX - box.left, box.width), y: part(ev.clientY - box.top, box.height), kind: this.state.kind }]);
    }
    remove(index) {
        if (!this.props.readonly) {
            this.save(this.marks.filter((_mark, at) => at !== index));
        }
    }
}
registry.category("fields").add("car_marks", { component: CarMarks, supportedTypes: ["json"] });
