
class homeController {
    async home(req, res) {
        try {
            return res.render("homepage", {
                title: "User management homepage"
            })
        } catch (error) {
            return res.redirect('/')
        }
    }
}



module.exports = new homeController()