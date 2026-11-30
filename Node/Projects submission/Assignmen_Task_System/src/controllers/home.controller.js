class homeController {
    async home(req, res) {
        try {
            return res.render("home", {
                title: "Homepage"
            })
        } catch(error) {
            console.log(error);
            
            return res.redirect("/")
        }
    }
}


module.exports = new homeController()