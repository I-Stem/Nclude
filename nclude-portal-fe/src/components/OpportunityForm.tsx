import React, { useState, useEffect, ChangeEvent, useRef } from "react";
import "./component.css";
import { useNavigate } from "react-router-dom";
import { makeAuthenticatedPostForFile } from "../utils/fetchUtils";
import { PARSE_LINKEDIN, PARSE_RESUME } from "../utils/constants";
import { Bounce, ToastContainer, toast } from "react-toastify";
import uploadImg from "../assets/upload-img.svg";
import or from "../assets/or.svg";

interface FormData {
  file: File | null;
  tag: string,
  fileName: string,
  linkedIn: string
}

const OpportunityForm = (props:any) => {
  const navigate = useNavigate();

  const inputRef = useRef<HTMLInputElement>(null);
  
  function handleSkip(event:any): void {
    event.preventDefault();
    navigate("/opportunity/chatbot");
  }
  // react states
  const [formData, setFormData] = useState<FormData>({
    file: null,
    tag: "",
    fileName: '',
    linkedIn : ''
  });
  const [isDirty, setIsDirty] = useState(true);
  const [fileName, setFileName] = useState("");
  // const [linkedIn,setLinkedIn] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [error, setError] = useState('');

  //drag to upload
      const [dragging, setDragging] = useState(false);
    
      // Handlers for drag events
      const handleDragEnter = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(true);
      };
    
      const handleDragLeave = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
      };
    
      const handleDragOver = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
      };
    
      const handleDrop = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
    
        if (e.dataTransfer.files.length > 1) {
          alert("Please drag and drop only one file at a time.");
          return;
        }
    
        const droppedFile = e.dataTransfer.files[0]; // Get the first file
        if (droppedFile) {
          setFileName(droppedFile.name);
          setFormData({
            ...formData,
            file: droppedFile.name,
            fileName: droppedFile.name,
          });
        } else {
          setFileName(droppedFile.name);
          setFormData({
            ...formData,
            fileName: droppedFile.name,
          });
        }
      };

  const handleOptionChange = (event: any) => {
    setSelectedOption(event.target.value);
    handleChange(event);
  };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {

    const regex = /^https:\/\/www\.linkedin\.com\/in\/[a-zA-Z0-9-]+\/?$/;
    if (event.target.name === 'linkedIn') {
      if (event.target.value === '') {
        setError(''); // Clear error if the value is empty
      } else if (!regex.test(event.target.value)) {
        setError('Please enter a valid LinkedIn profile URL.');
      } else {
        setError(''); // Clear error if the value is valid
      }
    }
    const { name, value } = event.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    const file = event.target.files ? event.target.files[0] : null;
    if (file) {
      setFileName(file.name);
      setFormData({
        ...formData,
        file: files ? files[0] : null,
        fileName : file.name
      });
    } else {
      setFileName(event.target.value);
      setFormData({
        ...formData,
        fileName: event.target.value,
      });
    }
  };
  

  const handleSubmit = (event: any) => {
    event.preventDefault();
    const data = new FormData();
    if (formData.file) {
      data.append("file", formData.file);
      const url = PARSE_RESUME;

      const resumePromise = makeAuthenticatedPostForFile(url,data)
      .then((response) => {
        console.log("resp", response);
      })
      .catch((error) => {
        console.error("Error sending resume:", error);
      });

    }

    console.log("Form data:", formData);

      console.log("post file successful");
      if(props.for === 'job') {
        navigate('/opportunity/uploadingResume/recommend');
      } else {
        navigate('/opportunity/uploadingResume/career');
      }
      
  };

  //use Effects

  useEffect(() => {
    const isNotDirty =
      (formData.file != null || formData.linkedIn !== '') && !error;
    setIsDirty(!isNotDirty);
  }, [error, formData]);

  

  const handleInvalid = (event: any) => {
    console.log("invalid");
    setError('Please enter a valid LinkedIn profile URL.');
  };

  return (
    <>
      <form className="doc-form upload-doc-form" onSubmit={handleSubmit} aria-live="polite">
        {fileName!=='' && (
            <div role="alert" className="d-flex w-[90%] doc-upload-alert mb-5">
              <p>Media Uploaded Successfully!</p>
            </div>
          )}
        <div className="mb-3 input-div">
          <h2 id="formFileLabel" className="form-label">
            {formData.file === null ? "Upload your resume" : "File uploaded"}
          </h2>
          {/* <p>Add your Audio/Video here</p> */}
          <section
            tabIndex={0}
            className="upload-input-container"
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <img src={uploadImg} alt="" />
            <p style={{ fontSize: "1rem", color: "#000000" }}>
              Drag your file to start uploading
            </p>
            <img src={or} alt="" />
            <input
              className="form-control input-1"
              type="file"
              id="formFile"
              onChange={handleFileChange}
              name="file"
              accept=".pdf"
              aria-describedby="fileHelp"
              aria-labelledby="formFileLabel"
              required
            />
            <label htmlFor="formFile" className="upload-button" role="button">
            {fileName === "" ? "Browse files" : "Change File"}
            </label>
            <p
              className="filename"
              style={{ fontSize: "0.75rem", padding: "0", margin: "0" }}
            >
              {fileName}
            </p>
          </section>
          <p id="fileHelp">
          Supported Input Formats: PDF. Max file size limit - 300 mb
          </p>
          {/* <p className="filename">{fileName}</p> */}
        </div>  
        {/* <div className="mb-3 input-div" style={{ width: '50%'}}>
          <label htmlFor="tagS">
            <h2 id="tagLabel" className="form-label">
              Tag (Optional)
            </h2>
          </label>
          <div className="tag-dropdown" aria-live="off">
            <label htmlFor="tagSuggestions">
              <p id="tagInstructions">
                Choose existing tag or create new tag for this request by typing
                new value
              </p>
            </label>
            <div
              className="downshift-div dropdown"
              role="combobox"
              aria-haspopup="listbox"
              aria-owns="downshift-35-menu"
              aria-expanded="true"
            >
              <input
                ref={inputRef}
                className="downshift-input form-control input-3"
                id="tag"
                aria-autocomplete="list"
                aria-controls="downshift-35-menu"
                aria-labelledby="downshift-35-label"
                name="tag"
                value = {formData.tag}
                onChange={handleChange}
                onFocus={onInputFocus}
                onBlur={onInputBlur}
              />
              <button
                className={`downshift-toggle-button ${isDropdownOpen ? 'show' : ''}`}
                type="button"
                // onClick={toggleInputFocus}
                aria-expanded={isDropdownOpen}
                // data-bs-toggle="dropdown"
                onClick={toggleTagInputFocus}
              >
                <svg
                  className="MuiSvgIcon-root"
                  focusable="false"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M7 10l5 5 5-5z"></path>
                </svg>
              </button>
              <div className="dropdown">
              {isDropdownOpen && downshiftMenu.length && <ul className="dropdown-menuu">
              {downshiftMenu.map((li, index) => {
                return (
                  <li
                    className="downshift-item dropdown-item"
                    role="option"
                    aria-selected="false"
                    id="downshift-35-item-0"
                    style={{}}
                    key={index}
                    onClick={()=>handleDropdownItemClick(li)}
                  >
                    {li}
                  </li>
                );
              })}
              </ul>}
            </div>
            </div>  
          </div>
        </div> */}


        {/* <footer className="form-footer">
          <button
            type="submit"
            className="btn btn-primary btn-center submit"
            onClick={handleSubmit}
            disabled={isDirty}
          >
            Submit
          </button>
        </footer> */}
      </form>
      <div style={{ width: '100%',paddingTop: '2rem',gap:'2rem' }} className="d-flex items-center justify-center">
      {props.for !=="job" && <button
          type="submit"
          className="doc-submit doc-submit-skip px-2"
          onClick={handleSkip}
        >
          Skip
        </button>}
        <button
          type="submit"
          className="doc-submit"
          disabled={isDirty}
          // onSubmit={handleSubmit}
          onClick={handleSubmit}
        >
          Submit
        </button>
      </div>
    















    {/* <form className="doc-form opportunity-form"  onSubmit={handleSubmit}>
      <ToastContainer
        position="top-right"
        autoClose={8000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable={false}
        pauseOnHover
        theme="light"
        transition={Bounce}
        role="alert"
        aria-live="polite"
        aria-atomic="true"
      />
      <ToastContainer />
      <div className="mb-3 input-div">
        <h2 id="formFileLabel" className="form-label">
          {formData.file === null?"Upload your resume":"File uploaded"}
        </h2>
        <p>{fileName}</p>
        <p>Supported Input Formats: PDF. Max file size limit - 300 mb</p>
        <input
          aria-label="upload file"
          className="form-control input-1"
          type="file"
          id="formFile"
          onChange={handleFileChange}
          onInvalid={handleInvalid}
          name="file"
          accept=".pdf"
          role="button"
          aria-labelledby="formFileLabel"
          disabled={formData.linkedIn !== ''}
        />
        <label htmlFor="formFile" className="upload-button" role="button">
          {fileName===''?'Upload File':'Change File'}
        </label>
      </div>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      
      <footer className="form-footer" style={props.for==='job'?{justifyContent:"end"}:{}}>
      {props.for !=="job" && <button
          type="submit"
          className="btn btn-primary btn-center submit"
          onClick={handleSkip}
        >
          Skip
        </button>}
        <button
          type="submit"
          className="btn btn-primary btn-center submit"
          onClick={handleSubmit}
          disabled={isDirty}
        >
          Submit
        </button>
      </footer>
    </form> */}
    </>
  );
};

export default OpportunityForm;
