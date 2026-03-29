import React, { useEffect } from 'react'
import { IBook } from '../utils/types'
import BookCard from './BookCard'

interface BookListProps {
    books : IBook[];
    title : string;
}

const BookList: React.FC<BookListProps> =({books,title})=> {
  useEffect(()=>{
    // console.log("list updated!",books);
  },[books])
  return (
    <div className='component-container profile-container'>
      <div className='flex items-center justify-left bookshelf-list'>
        {/* <h2 className='text-[24px]'>{title}</h2> */}
        {
            books.map((book,index)=> (
                <BookCard key={book._id} book={book} />
            ))
        }
    </div>
    </div>
  )
}

export default BookList