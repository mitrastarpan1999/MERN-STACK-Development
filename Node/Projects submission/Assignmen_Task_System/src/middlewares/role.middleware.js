
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
    if (!req.user) {
      return res.redirect("/login");
    }

    if(!allowedRoles.includes(req.user.role)){
        console.log("Youre not allowed");
        
        return res.redirect("/dashboard")
    }

    next()

}
}


module.exports = authorizeRoles ;