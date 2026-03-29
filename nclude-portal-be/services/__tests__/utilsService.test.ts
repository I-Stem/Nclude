// import { generateToken, generateApprovalToken, validateAndNormalizeIndianPhoneNumbers, sendEmailForAccessRequestForLibrary, searchBooks } from './../utilsService';
// import jwt from 'jsonwebtoken';
// import { sendEmailFromSes } from './../awsService';
// import Book from '../../models/book';



// jest.mock('jsonwebtoken', () => ({
//     sign: jest.fn(()=> 'dummy_token'),
// }));

// jest.mock('../../models/book' , ()=>({
//     find : jest.fn().mockReturnThis as jest.Mock<any, any>,
//     skip : jest.fn().mockReturnThis as jest.Mock<any, any>,
//     limit: jest.fn().mockResolvedValue([
//         {
//           _id: '1',
//           title: 'Test Book',
//           author: 'Author',
//           language: 'English',
//           ISBN: '12345',
//           category: 'Category',
//           topics: ['topic1', 'topic2'],
//           publicationDate: new Date(),
//           formats: [
//             {
//               formatType: 'pdf',
//               url: 'http://example.com/book.pdf',
//               fileSize: 1024,
//             },
//           ],
//           downloads: 0,
//           rating: 5,
//         },
//     ]) as jest.Mock<any, any>,
// }))

// jest.mock('./../awsService', () => ({
//     sendEmailFromSes: jest.fn(),
// }));

// describe('utilsService' , ()=> {
//     beforeEach(()=>{
//         jest.clearAllMocks();
//     });


//     describe('generateToken',()=>{
//         it('should generate a JWT token',()=>{
//             const user = {_id : '123',role:'user'};

//             const token = generateToken(user as any);
//             expect(jwt.sign).toHaveBeenCalled();
//             expect(typeof token).toBe('string');
//         })
//     });

//     describe('generateApprovalToken',()=>{
//         it('should generate an approval token',()=>{
//             const token = generateApprovalToken('9191919191','test@gmail.com');
//             expect(jwt.sign).toHaveBeenCalled();
//             expect(typeof token).toBe('string');
//         })
//     })

//     describe('validateAndNormalizeIndianPhoneNumbers',()=>{
//         it('should validate and normalize Indian phone numbers',()=>{
//             const phoneNumbers = ['+911234567890', '1234567890', 'invalid'];
//             const validPhoneNumbers = validateAndNormalizeIndianPhoneNumbers(phoneNumbers);
//             expect(validPhoneNumbers).toEqual(['1234567890', '1234567890']);
//         })
//     })

//     describe('searchBooks',()=>{
//       it('Should return the list of books', async ()=>{
//         const query = 'Test';
//         const page = 1;
//         const limit = 10;
    
//         const books = await searchBooks(query, page, limit);
//         expect(Book.find as jest.Mock).toHaveBeenCalledWith({
//             $or: [
//               { title: { $regex: expect.any(RegExp) } },
//               { author: { $regex: expect.any(RegExp) } },
//               { topics: { $regex: expect.any(RegExp) } },
//             ],
//           });  
          
//           expect(Book.skip as jest.Mock).toHaveBeenCalledWith((page - 1) * limit);
//           expect(Book.limit as jest.Mock).toHaveBeenCalledWith(limit);

//           expect(books).toEqual([
//             {
//               _id: expect.any(String),
//               title: expect.any(String),
//               author: expect.any(String),
//               language: expect.any(String),
//               ISBN: expect.any(String),
//               category: expect.any(String),
//               topics: expect.any(Array),
//               publicationDate: expect.any(Date),
//               formats: expect.any(Array),
//               downloads: expect.any(Number),
//               rating: expect.any(Number),
//             },
//           ]);
//       });
//     })
// })
