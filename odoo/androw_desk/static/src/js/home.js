import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { DeskPage } from "./pieces";

export class DeskHome extends DeskPage {
    static template = "androw_desk.Home";
    source = ["desk.home", "data"];

    setup() {
        this.menus = useService("menu");
        super.setup();
    }
    get apps() {
        const tiles = Object.fromEntries(this.state.d.tiles.map((tile) => [tile.menu, tile]));
        const apps = this.menus.getApps().filter((app) => app.xmlid !== "androw_desk.menu_root");
        return {
            live: apps.filter((app) => tiles[app.xmlid]).map((app) => ({ app, ...tiles[app.xmlid] })),
            rest: apps.filter((app) => !tiles[app.xmlid]),
        };
    }
    openApp(app) {
        return this.menus.selectMenu(app);
    }
}
registry.category("actions").add("androw_desk.home", DeskHome);
