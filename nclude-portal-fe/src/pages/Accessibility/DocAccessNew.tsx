/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useEffect, useRef, useState } from "react";
import DocAccessibilityForm from "../../components/DocAccessibilityForm";
import DocList from "../../components/DocAccessList";
import HelperAccordion from "../../components/helperAccordion";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import SideBar from "../../components/Sidebar";
import useWindowWidth from "../../utils/windowWidth";
import AccessibilityHelperModal from "../../components/accessibilityHelper";

function DocAccessNew() {
  const navigate = useNavigate();

  const [show, setShow] = useState(false);
    
      const handleClose = () => setShow(false);
      const handleShow = () => setShow(true);


  const mainRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  const handleLinkClick = () => {
    // setActiveLink("File Upload");
    navigate("/docaccess/new");
  };
  useEffect(()=>{
    if(localStorage.getItem('token')===null || localStorage.getItem('token')===undefined){
        navigate('/login');
      }
      
    document.title = 'Document Accessibility Request - Nclude Portal'
  },[])

  const toggleToPrevReq = () => {
    navigate('/docaccess');
  }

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
    <div className="containerr">
      {!isMobile && <Header activePage='doc' curr={0}/>}
      <div className="page-container">
        <SideBar activePage="docAccessibility"/>
        {isMobile && <header className="mobile-header">
      <div className="accessibility-header" id="accessibility-menu" tabIndex={-1}>
        <div tabIndex={0} className="active-accessibility-header">{'Convert Document'}</div>
        <div tabIndex={0} onClick={()=> toggleToPrevReq()}>Previous Requests</div>
      </div>  
    </header>}
        <div className="doc-container" role="main" tabIndex={-1} style={{ paddingTop: isMobile?"2rem":""}}>
          <h1 className="display-title" ref={mainRef} tabIndex={-1} >{"Document Accessibility"}</h1>
          {/* <HelperAccordion val='doc' /> */}
          <section>
          <a className="sr-only"
             tabIndex={0}
            href="#accessibility-menu"
            >To move to document accessibility menu press enter</a>
          <p className="accessibility-helper">To know how this service of document accessibility works, please 
             <span 
            className="click"
            onClick={()=> handleShow()}
            aria-label="Learn how document accessibility works"
            >
               {' click here'}
            </span></p>
            <AccessibilityHelperModal show={show} handleClose={handleClose} parent={'doc'}/>
          </section>
          <section className="component-container form-container upload-form-container" aria-labelledby="upload-form-heading">
            <DocAccessibilityForm />
          </section>
        </div>
      </div>
    </div>
  );
}

export default DocAccessNew;
