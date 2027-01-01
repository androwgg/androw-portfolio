{
    "name": "Dish Cost",
    "version": "18.0.1.0.0",
    "summary": "What every plate really costs, and what happens to the menu when the price of meat goes up",
    "author": "Androw Kaoud",
    "website": "https://androwgg.github.io/androw-portfolio/",
    "license": "LGPL-3",
    "category": "Sales/Sales",
    "depends": ["androw_desk", "mail"],
    "data": ["security/groups.xml", "security/ir.model.access.csv", "views/dish_views.xml", "views/overview.xml"],
    "assets": {"web.assets_backend": ["dish_cost/static/src/overview/*"]},
    "application": True,
}
