//defines User model
//What actually user document might look like


let mongoose = require('mongoose');

let bcrypt = require('bcryptjs');
let validator = require('validator'); //to validate emails

let jwt = require('jsonwebtoken');

require('dotenv').config();

/*
    Middleware is used to customize the behavior of mongoose models.
    with Middleware we can register some events to run before or after events occurs
*/

//Define user model
// A model describes the structure and rules for user documents

//create schema object
let userSchema = mongoose.Schema({
    //Name field
    name: {
        type: String,      //Value must be text
        required: true,     // Name is required
        trim: true
    },

    //Age field
    age: {
        type: Number,       //Value must be a number
        default: 0,        // If age is not provided, deafult to 0

        //custom validator for age
        validate(value) {
            if (value < 0) {
                throw new Error('Age must be a positive number');
            }
        }

    },

    //Email field
    email: {

        type: String,           //Value must be text
        required: true,         //Email is required
        lowercase: true,         //Convert email to lowercae automatically
        trim: true,
        unique:true,
        //custom validator for email
        validate(value) {
            //Use validator package to check email format
            if (!validator.isEmail(value)) {
                throw new Error('Invalid email')
            }
        }


    },

    //Password
    password: {
        type: String,           //Value must be text
        required: true,         //Password is required
        minlength: 7,            //Password must have at least 7 characters
        trim: true,

        //Custom validation for password
        validate(value) {
            //Rejetc passwords that conatain the word "password"
            if (value.toLowerCase().includes('password')) {
                throw new Error('Password cannot conatin "password"');

            }
            //Reject passwords that conatin a weak numeric pattern
            if (value.includes('1234567')) {
                throw new Error('Password cannot conatin "1234567"');

            }
        }
    },
    tokens: [
        {
            token:{
                type:String,
                required:true
            }
        }
    ]
})

//methods allows for us to make instance functions
userSchema.methods.generateAuthToken = async function(){

    let user = this; //grab the current user instance of the user model

    //use .sign() in order to generate a token
    let token = jwt.sign({_id: user.id.toString()}, process.env.JWT_SECRET || 'abracadabra');

    //update the tokens login array by adding in the new authentication token to token array
    user.tokens = user.tokens.concat({token:token});

    //save the user to save the new authentication token
    await user.save();

    return token;
}

//statics allows for us to make model function
userSchema.statics.findByCredentials = async(email, password) => {

    //call find one function - find based on user's email
    let user = await User.findOne({email});

    //if no matching user, throw an error
    if(!user){
        throw new Error('Unable to login');
    }

    //check to see if the password matches
    let isMatch = await bcrypt.compare(password, user.password);

    //if the password is incorrect, throw an Error

    if(!isMatch){
        throw new Error('Unable to Login!');
    }

    return user;
}



// use middleware to do something to the schema
//use pre() -> to do something before the schema is saved
// use post() - to do something after the schema is saved
//we will use pre()
// pre takes two arguments
//action- validate, save, remove, ore init -> we will use save
//2. an inline function that tells what will happen

userSchema.pre('save', async function () {
    // use this as a refernce to the current document that is being saved
    // implies that we are doing something to the user item before being saved to the DB

    let user = this;

    //  console.log('Just before saving!')

    // now we can hash the password,
    //first check to see if the password has been changed or hashed already
    if (user.isModified('password')) {

        user.password = await bcrypt.hash(user.password, 8);
    }
})

let User = mongoose.model('User', userSchema);

//Exports the model so other files can use it
module.exports = User;