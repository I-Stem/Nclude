# Backend Application for I-Stem Library

## This backend application powers the functionalities of I-Stem Library, providing APIs for user authentication, book management, and other features.

### Features
* User Authentication (Signup, Login, OTP Verification)
* Book Management (Upload, Search, Download Formats)
* Organization Features (Whitelist Phone Numbers, Request Access)
*  Comment and Review System (Planned for future release)


### Getting Started (Prerequisites)
* Node.js (version 12.x or higher)
* MongoDB (version 4.x or higher)

### Usage
The backend application provides several endpoints under /api/ prefix:

* /api/auth/signup: Sign up a new user
* /api/auth/login: Log in an existing user
* /api/auth/requestAccess : Send request to devteam for Library Access

* /api/user/getUserInfo : Get Details of a user (Requires authentication)
* /api/user/getBooks : Get the books in library (Requires authentication)
* /api/user/getBooksByCat : Get the books in a particular category(Requires authentication)
* /api/user/saveBook : Save the book in a particular format in user's self (Requires authentication)
* /api/user/getSavedBooks : Get all the saved books for the user (Requires authentication)
* /api/user/requestFormat : Request a book format which is not present currently from the conversion api


* /api/book/upload: Upload a new book (Requires authentication)

* /api/org/uploadFileWithUsers : Whitelist the list of phonenumbers present in the csv file (Requires authentication) 
* /api/org/approval : Approve the user requesting library access via dev-team email

#### Other helper functions are documented itself in the code.


[Architectural design doc](https://docs.google.com/document/d/1KcLla8B8eqmjVQrUXJSTY4a-nxIpF8Ih/edit?usp=sharing&ouid=105762977457963819017&rtpof=true&sd=true)