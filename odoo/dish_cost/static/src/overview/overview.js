import { registry } from "@web/core/registry";
import { DeskPage, Ring } from "@androw_desk/js/pieces";

const FOOD = ["#ff8f7a", "#ffc65c", "#8ed081", "#6fc3d8", "#d9a07a", "#e9dcc3"];

/** The menu as plates: the rim shows what each plate is made of, and a slider raises one price to see who stops paying. */
export class DishOverview extends DeskPage {
    static template = "dish_cost.Overview";
    static components = { Ring };
    source = ["kitchen.dish", "desk_data"];

    setup() {
        super.setup();
        Object.assign(this.state, { item: 0, rise: 0 });
    }
    get item() {
        return this.state.d.items.find((item) => item.id === this.state.item) || this.state.d.items[0];
    }
    get plates() {
        const factor = 1 + this.state.rise / 100;
        return this.state.d.dishes.map((dish) => {
            const parts = dish.parts.map((part) => ({ ...part, cost: part.cost * (this.item && part.item === this.item.id ? factor : 1) }));
            const cost = parts.reduce((sum, part) => sum + part.cost, 0), share = dish.price ? (cost / dish.price) * 100 : 0;
            const top = parts.slice(0, 5), rest = parts.slice(5).reduce((sum, part) => sum + part.cost, 0);
            return {
                ...dish, cost, share, left: dish.price - cost, status: cost > dish.price ? "loss" : share > dish.target ? "tight" : "good",
                suggested: Math.ceil(+((cost / dish.target) * 100).toFixed(6) / 5) * 5, hit: this.state.rise && dish.parts.some((part) => this.item && part.item === this.item.id),
                legend: top.map((part, index) => ({ name: part.name, v: part.cost, c: FOOD[index] })),
                arcs: [...top.map((part, index) => ({ v: part.cost, c: FOOD[index] })), { v: rest, c: FOOD[5] }],
            };
        }).sort((a, b) => b.share / b.target - a.share / a.target);
    }
    get bad() {
        return this.plates.filter((plate) => plate.status !== "good").length;
    }
    get average() {
        const plates = this.plates;
        return plates.reduce((sum, plate) => sum + plate.share, 0) / (plates.length || 1);
    }
}
registry.category("actions").add("dish_cost.overview", DishOverview);
