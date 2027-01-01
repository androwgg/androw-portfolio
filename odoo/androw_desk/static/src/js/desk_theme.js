import { patch } from "@web/core/utils/patch";
import { registry } from "@web/core/registry";
import { cookie } from "@web/core/browser/cookie";
import { useBus } from "@web/core/utils/hooks";
import { WebClient } from "@web/webclient/webclient";

// the charts of Odoo pick their text colour from this cookie
cookie.set("color_scheme", "dark");

/** The open app names itself on <body>, and the stylesheet gives it its own accent colour. */
patch(WebClient.prototype, {
    setup() {
        super.setup();
        const mark = () => {
            document.body.dataset.desk = (this.menuService.getCurrentApp()?.xmlid || "").split(".")[0];
        };
        useBus(this.env.bus, "MENUS:APP-CHANGED", mark);
        mark();
    },
});

/** Amounts already use 1, 2, 3 in Arabic Odoo while dates use the Arabic digits. One set of digits is easier to read. */
registry.category("services").add("androw_desk.digits", {
    dependencies: ["localization"],
    start() {
        luxon.Settings.defaultNumberingSystem = "latn";
    },
});
