{
    "name": "Androw Desk",
    "version": "18.0.1.0.0",
    "summary": "A dark glass look for Odoo, a home screen with live numbers, and the chart pieces my other modules are drawn with",
    "author": "Androw Kaoud",
    "website": "https://androwgg.github.io/androw-portfolio/",
    "license": "LGPL-3",
    "category": "Themes/Backend",
    "depends": ["web", "mail"],
    "data": ["views/page_frame.xml", "views/home_views.xml"],
    "assets": {
        # the variables go in the screens only: reports are printed on white paper and keep Odoo's own colours
        "web.assets_backend": [
            ("prepend", "androw_desk/static/src/scss/variables.scss"),
            "androw_desk/static/src/scss/fonts.scss",
            "androw_desk/static/src/scss/look.scss",
            "androw_desk/static/src/scss/pieces.scss",
            "androw_desk/static/src/js/*.js",
            "androw_desk/static/src/xml/*.xml",
        ],
        "web.assets_backend_lazy": [("prepend", "androw_desk/static/src/scss/variables.scss")],
        "web.assets_frontend": [
            "androw_desk/static/src/scss/fonts.scss",
            "androw_desk/static/src/scss/login.scss",
        ],
    },
    "application": True,
}
