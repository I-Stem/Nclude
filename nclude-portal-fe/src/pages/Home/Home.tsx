import React,{useEffect,useState} from 'react'
import { useNavigate } from "react-router-dom";
import { makeAuthenticatedGet, makeAuthenticatedPost } from '../../utils/fetchUtils';
import { GET_BOOKS, GET_BOOKS_BY_CAT, GET_USER_INFO } from '../../utils/constants';
import { IBook } from '../../utils/types';
import BookList from '../../components/BookList';
import Header from '../../components/Header';
import Pagination from '../../components/Pagination';
import SideBar from '../../components/Sidebar';
import useWindowWidth from '../../utils/windowWidth';


const Home=()=>{

  const navigate = useNavigate();
  const [books, setBooks] = useState<IBook[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [page , setPage] = useState(1);
  const [limit , setLimit] = useState(5);
  const [totalBooks , setTotalBooks] = useState(0);
  const [displayStatus , setDisplayStatus] = useState<"all"|"category"|"search">("all");
  const [title , setTitle] = useState("All Books");
  const [category , setCategory] = useState('');
  const [message , setMessage] = useState('');
  const [totalPages,setTotalPages] = useState(1);


  const categories = [
    "News",
    "Latest arrivals",
    "Fiction",
    "Nonfiction",
    "Children Books",
    "School Textbooks",
    "University textbooks",
    "Competitive Exams preparation material",  
    "Information related to disability",
  ]



  useEffect(()=>{
    if(localStorage.getItem('token')===null || localStorage.getItem('token')===undefined){
        navigate('/login');
      }
    document.title = 'I-Stem Library - Nclude Portal'
    fetchBooks();
  },[])

  useEffect(()=>{
    if(displayStatus==='all')
    fetchBooks();
    else if(displayStatus==="category")
    fetchBooksByCategory();
  },[page])
  
  const fetchBooks = async (query = '') => {
    try {
      const url = query ? `${GET_BOOKS}?search=${query}&page=${page}&limit=${limit}` : GET_BOOKS + `?page=${page}&limit=${limit}`;
      const response = await makeAuthenticatedGet(url);
      const temp = response;
      // console.log(temp);
      setTotalBooks(temp.totalBooks);
      setBooks(temp.books);
      setTotalPages(Math.floor((temp.totalBooks - 1) / limit) + 1);
      
      
    } catch (error:any) {
      if(error.response && error.response.data)
      {
        
        setMessage(error.response.data.message);
      }
      console.error("Error fetching books: ", error);
    }
  };

  const fetchBooksByCategory = async ()=>{
    try {
      const url = GET_BOOKS_BY_CAT + `?page=${page}&limit=${limit}`;
      const response = await makeAuthenticatedPost(url,JSON.stringify({category:category}));
      // console.log(response);
      setTotalBooks(response.totalBooks);
      setBooks(response.books);
      setTotalPages(Math.floor((response.totalBooks - 1) / limit) + 1);
    } catch (error:any) {
      console.error("Error fetching books: ", error);
      if(error.response && error.response.data)
      {
        
        setMessage(error.response.data.message);
      }
      setMessage(error.message);
    }
  }

  const handleBookSearch = async (event:any)=>{
      event.preventDefault();
      setPage(1);
      setDisplayStatus("all");
      setTitle("Search Results....");
      fetchBooks(searchQuery);
  }

  const handleAllBooksDisplay =  async ()=>{
      setTitle("All Books");
      setPage(1);
      setDisplayStatus("all");
      await fetchBooks();
  }


  const handleCategoryBooksDisplay = ()=>{
       setTitle("");
       setPage(1);
       setDisplayStatus("category");
       setBooks([]);
  }

  const handleCategorySearch = async ()=>{
      setTitle(category);
       await fetchBooksByCategory();

  }


  const handleLeftPaginationClick = async()=>{
           if(page>1)
           {
            setPage((prev)=> prev - 1);
           }
  }

  const handleRightPaginationClick = async()=>{
        const maxPage = Math.floor((totalBooks - 1) / limit) + 1;
        // console.log(maxPage);
        if(page<maxPage){
           setPage((prev)=> prev + 1)
        }
  }

  const onPageChange = (newPage:any) => {
    if (newPage < 1 || newPage > totalPages) return; // Prevent going out of bounds
    setPage(newPage);
  };

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <div className=''>
        {!isMobile && <Header />}
        <div className='page-container'>
          <SideBar activePage='Library'/>
        <div className='doc-container'>
        <h2 className="display-title" >
        Welcome to I-Stem Library
    </h2>
        {/* <div className='flex items-center justify-center mt-6'>
          <h1 className='text-2xl'>Welcome to I-Stem Library</h1>
        </div> */}
       

        <div className='border-2 border-white px-12 py-4 my-8'>
            <nav aria-label="Browse selection navigation region">
              <button className={`py-4 mr-8 ${displayStatus === 'all' ? 'text-[#9AFE43] border-b-2 border-[#9AFE43]' : ''}`} onClick={handleAllBooksDisplay}>Browse All Books</button>
              <button className={`py-4 mr-8 ${displayStatus === 'category' ? 'text-[#9AFE43] border-b-2 border-[#9AFE43]' : ''}`} onClick={handleCategoryBooksDisplay}>Books By Category</button>
            </nav>
        </div>
        <header className=''>
        <div className="search-div">
              <form className="d-flex search-form" role="search" onSubmit={handleBookSearch}>
                <label htmlFor="searchInput" className="visually-hidden">
                  Search books, topic, author
                </label>
                <input
                  id="searchInput"
                  className="form-control me-2 search-input"
                  type="search"
                  placeholder="Search books, topic, author"
                  aria-label="Search books, topic, author"
                  value={searchQuery}
                  onChange={(e)=>{setSearchQuery(e.target.value)}}
                />
                <button className="btn search-btn" type="submit">
                  Search
                </button>
              </form>
            </div>
        {/* <input className='w-[300px] h-[40px] text-black rounded px-4' placeholder='Search Book ,topic ,author' value={searchQuery} onChange={(e)=>{setSearchQuery(e.target.value)}}/>
        <button className='bg-[#A643FE] w-[100px] h-[40px] rounded' onClick={handleBookSearch}>Search</button> */}
        </header>
        {
          displayStatus==="category" && <div className='text-black flex justify-center items-center my-4'>
                <select onChange={(e)=>{setCategory(e.target.value)}} className='w-[25rem] h-[2.5rem] rounded'>
                      <option value="">Select A Category</option>
                          {
                            categories.map((category,index)=> (
                              <option value={category} key={index}>{category}</option>
                            ))
                          }
                </select>
                <button className='bg-[#A643FE] w-[150px] h-[2.5rem] text-white rounded' onClick={handleCategorySearch}>Search</button>

          </div>
        }
        <div className=''>
            <BookList 
            title={title}
            books={books}
            />
        </div>
        <Pagination 
          pageNumber={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
        </div>
        </div>
    </div>
  )
}

export default Home