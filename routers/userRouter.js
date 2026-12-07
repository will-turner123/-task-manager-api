//Import Express
let express = require('express');

//Load our environment variables
require('dotenv').config();

//Import models
let User = require('../models/user');

let authenticate = require('../middleware/auth');
//Create a new router
let router = new express.Router();

//USER ROUTES
/*
POST  /users
GET   /users
GET   /users/:id
PATCH /users/:id
DELETE /users/:id
*/

//CREATE USER - Signup Route
router.post('/users', async (req, res) => {

    //Create a new user from JSON body sent by Postman
    let user = new User(req.body);
   

    try {

        await user.save();
        let token = await user.generateAuthToken();
		res.status(201).send({user,token});
    }
    catch (error) {
        if (error.code === 11000) {
            return res.status(400).send('Email already exists');
        }
        res.status(400).send(error.message)
    }
})

//login route
router.post('/users/login', async(req,res)=>{

    try{
        //try to test the user's credentials
        let user = await User.findByCredentials(req.body.email, req.body.password);

        //generate authentication token
        let token = await user.generateAuthToken();
        res.send({user,token});
       

    }
    catch(error){
        res.status(400).send(error);
    }
})

// display the user that is logged in
router.get('/users/me', authenticate, async(req,res)=>{
    res.send(req.user);
})

// logout route
router.post('/users/logout', authenticate, async(req, res) => {
	try
	{
		req.user.tokens = req.user.tokens.filter((token) => {
			return token.token !== req.token;
		});
		await req.user.save();
		res.send();
	}
	catch(error)
	{
		res.status(500).send();
	}
});

// logout All - clear the array of tokens
router.post('/users/logoutAll', authenticate, async(req, res) => {
	try
	{
		req.user.tokens = [];
		await req.user.save();
		res.send();
	}
	catch(error)
	{
		res.status(500).send();
	}
});


//GET ALL USERS
// router.get('/users',authenticate,async (req, res) => {
//     try {

//         //Find all the user documents from Users collection
//         let users = await User.find({});

//         //Send them back as JSON
//         res.send(users);

//     }
//     catch (error) {
//         res.status(500).send(error.message);
//     }
// })

// GET A USER BY ID
router.get('/users/:id', async (req, res) => {

    //Extract id from route parameter
    let id = req.params.id;
    try {

        //Find one user by id
        let user = await User.findById(id);

        //If user does not exists, send a response of 404
        if (!user) {
            return res.status(404).send('User not found');
        }
        res.send(user);
    }
    catch (error) {
        res.status(400).send(error.message);
    }
})

// UPDATE A USER BY ID
router.patch('/users/:id', async (req, res) => {

    //Extract fields that user is trying to update
    const updates = Object.keys(req.body);

    // Fields allowed to be updated
    const allowedUpdates = ['name','age','email','password'];


    //Check if every field in a request is allowed
    const isValidOperation = updates.every(field => allowedUpdates.includes(field));

    //If user tries to update _id or __v or any invalid field
    if(!isValidOperation) {
        return res.status(400).send("Invalid updates! You cannot update _id or __v");
    }

    try{

        let user = await User.findById(req.params.id);

        //use forEach in order to check for and update the values in the DB
        updates.forEach((update)=>{
            user[update]= req.body[update];
        });

        // call save
        await user.save();

        //Find user by ID and update the document
        // const user = await User.findByIdAndUpdate(
        //     req.params.id,    //Which user user wants to update
        //     req.body,         //What to update
        //     {
        //         new:true,    //Return updated document
        //         runValidators: true   //Apply model validations
        //     }
        // )
        
        //If the user was not found
        if(!user){
            return res.status(404).send('User not found');
        }
        //Send the updated user
        res.send(user);


    }
    catch(error){
        res.status(400).send(error.message);
    }



})

//DELETE USER BY ID
router.delete('/users/:id', async (req, res) => {

    try{
        //Find the user by ID and delete the user
        const user = await User.findByIdAndDelete(req.params.id);

        //IF the user id not found
        if(!user){
            return res.status(404).send('User not found');
        }

        //Send deleted User
        res.send(user);
    }
    catch(error){
        res.status(500).send(error.message);
    }

})



module.exports = router;

