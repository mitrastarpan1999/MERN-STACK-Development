const generator = require("generate-password")



const randomPassword =  ()=> {
    const password =  generator.generate({
          length: 10,
          numbers: true,
        });

        return password
}


module.exports = randomPassword