/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useEffect, useRef, useState } from "react";
import DocAccessibilityForm from "../../components/DocAccessibilityForm";
import DocList from "../../components/DocAccessList";
import HelperAccordion from "../../components/helperAccordion";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import { useFontSize } from "../../components/contexts/AccessibilityContext";
import { fontSizeMap } from "../../utils/accessibilitySettings";
import SideBar from "../../components/Sidebar";
import { GET_ALL_ACCESSIBLE_DOCS } from "../../utils/constants";
import { makeAuthenticatedGet } from "../../utils/fetchUtils";
import { DocData, IBook } from "../../utils/types";
import useWindowWidth from "../../utils/windowWidth";

function DocAccess() {
  
  const { fontSize } = useFontSize();

  const [docs, setDocs] = useState<DocData[]>([]);
  const [page , setPage] = useState(1);
  const [limit , setLimit] = useState(5);
  const [message , setMessage] = useState('');
  const [totalPages,setTotalPages] = useState(1);
  const [searchText,setSearchText] = useState("");

  const navigate = useNavigate();

  const mainRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  
  const location = useLocation();

  const handleLinkClick = () => {
    // setActiveLink("File Upload");
    navigate('/docaccess/new');
  };

  const focusAccessibilityMenu = () => {
    console.log("shifting focus")
    if (menuRef.current) {
      menuRef.current.focus();
    }
  };


  function handleSearchText(event: any): void {
    setSearchText(event.target.value);
  }

  function handleSearchSubmit(event: any): void {
    event.preventDefault();
    console.log(searchText);
    const searchDocs = docs.filter((doc)=> {
      return (doc.fileName.includes(searchText) || doc.tag?.includes(searchText));
    });
    setDocs(searchDocs);
  }

  const fetchDocs = async ()=> {
    try {
      const url = GET_ALL_ACCESSIBLE_DOCS + `?page=${page}&limit=${limit}`;
      const response = await makeAuthenticatedGet(url);
      const temp = response;
      console.log("docs",temp);
      setDocs(temp.documents);
      setTotalPages(Math.floor((temp.totalBooks - 1) / limit) + 1);
      
      
    } catch (error:any) {
      if(error.response && error.response.data)
      {
        
        setMessage(error.response.data.message);
      }
      console.error("Error fetching books: ", error);
    }
  }

  const toggleToConvertDoc = ()=> {
    navigate('/docaccess/new');
  }

  useEffect(()=>{
    if(localStorage.getItem('token')===null || localStorage.getItem('token')===undefined){
        navigate('/login');
      }
    document.title = 'Document Accessibility - Nclude Portal'
    fetchDocs();

    const intervalId = setInterval(fetchDocs, 0.5 * 60 * 1000);  // Set up an interval to call fetchDocs every 15 minutes

    return () => clearInterval(intervalId);  // Clean up the interval on component unmount
  },[])

  useEffect(() => {
    // Set focus on the main content when the route changes
    if (mainRef.current) {
      mainRef.current.focus();
    }
  }, [location]);


  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <div className='containerr'>
  {!isMobile && <Header activePage='doc' curr={1}/>}
  <div className="page-container">
    <SideBar activePage="docAccessibility"/>
    {isMobile && <header className="mobile-header">
      <div className="accessibility-header" id="accessibility-menu" tabIndex={-1}>
        <div tabIndex={0}  onClick={()=> toggleToConvertDoc()}>{'Convert Document'}</div>
        <div tabIndex={0} className="active-accessibility-header">Previous Requests</div>
      </div>  
    </header>}
  <div className="doc-container" role="main" tabIndex={-1} style={{ paddingTop: isMobile?"2rem":""}}>
    <h1 className="display-title"  ref={mainRef} tabIndex={-1}>
    Previous Requests
    </h1>
    
    {/* <div className="d-flex justify-content-between">
      <HelperAccordion val='doc' />
      <button className="try-doc-access btn" onClick={handleLinkClick}>
        Convert a document
      </button>
    </div> */}
    
    <div>
      {/* <h2>Previous Requests</h2> */}
      <a className="sr-only"
             tabIndex={0}
            href="#accessibility-menu"
            >To move to document accessibility menu press enter</a>
      <section className="search-div">
        <form className="d-flex search-form" role="search" onSubmit={handleSearchSubmit}>
          <label htmlFor="searchInput" className="visually-hidden">
            Search document name or tags
          </label>
          <input
            id="searchInput"
            className="form-control me-2 search-input"
            type="search"
            placeholder="Search document name or tags..."
            aria-label="Search document name or tags"
            value={searchText}
            onChange={handleSearchText}
          />
          <button className="btn search-btn" type="submit" aria-label="search document">
            Search
          </button>
        </form>
      </section>
    </div>
    
    <section className="component-container" >
      <DocList docList={docs}/>
    </section>
  </div>
  </div>
  
</div>

  );
}

export default DocAccess;
