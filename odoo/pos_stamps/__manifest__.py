{
    "name": "Point of Sale Stamp Card",
    "version": "18.0.1.0.0",
    "summary": "Buy ten, get one free: the paper stamp card, inside the till",
    "author": "Androw Kaoud",
    "website": "https://androwgg.github.io/androw-portfolio/",
    "license": "LGPL-3",
    "category": "Sales/Point of Sale",
    "depends": ["androw_desk", "point_of_sale"],
    "data": [
        "security/ir.model.access.csv",
        "views/overview.xml",
        "views/stamp_views.xml",
        "views/settings_views.xml",
    ],
    "application": True,
    "assets": {
        "point_of_sale._assets_pos": [
            ("prepend", "androw_desk/static/src/scss/variables.scss"),
            "androw_desk/static/src/scss/fonts.scss",
            "pos_stamps/static/src/till/*",
        ],
        "web.assets_backend": ["pos_stamps/static/src/overview/*"],
    },
}
