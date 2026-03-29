import React, { useState, useEffect, ChangeEvent, useRef } from "react";
import "./component.css";
import { ADD_DOC_FILE, GET_ALL_ACCESSIBLE_DOCS } from "../utils/constants";
import {
  makeAuthenticatedGet,
  makeAuthenticatedPostForFile,
} from "../utils/fetchUtils";
import { useNavigate } from "react-router-dom";
import { Bounce, ToastContainer, toast } from "react-toastify";
import { DocData } from "../utils/types";
import uploadImg from "../assets/upload-img.svg";
import or from "../assets/or.svg";
import downArrow from "../assets/down-arrow.svg";

const DocAccessibilityForm = () => {
  const navigate = useNavigate();

  const inputRef = useRef<HTMLInputElement>(null);

  // react states
  const [formData, setFormData] = useState<DocData>({
    outputFormat: "",
    file: null,
    tag: "",
    fileName: "",
  });
  const [isDirty, setIsDirty] = useState(true);
  const [fileName, setFileName] = useState("");
  const [selectedOption, setSelectedOption] = useState("");
  const [allTags, setAllTags] = useState<any[]>([]);
  const [downshiftMenu, setDownShiftMenu] = useState<any[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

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

  // const handleOptionChange = (event: any) => {
  //   setSelectedOption(event.target.value);
  //   handleChange(event);
  // };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;
    setFormData({
      ...formData,
      [name]: value,
    });

    if (name === "tag") {
      const filteredItems =
        value === ""
          ? allTags
          : allTags.filter((item) =>
              item.toLowerCase().includes(value.toLowerCase())
            );
      setDownShiftMenu(filteredItems);
    }
  };

  const onInputFocus = () => {
    setIsDropdownOpen(true);
  };

  const onInputBlur = () => {
    setTimeout(() => {
      setIsDropdownOpen(false);
    }, 1000);
  };

  const toggleTagInputFocus = () => {
    if (inputRef.current) {
      if (!isDropdownOpen) {
        inputRef.current.focus();
      } else {
        inputRef.current.blur();
      }
    }
  };

  const handleDropdownItemClick = (value: any) => {
    console.log(value);
    setFormData({
      ...formData,
      tag: value,
    });
    setIsDropdownOpen(false);
  };

  const fetchDocs = async () => {
    try {
      const url = GET_ALL_ACCESSIBLE_DOCS;
      const response = await makeAuthenticatedGet(url);
      const temp = response;
      const tags: any[] = [];
      temp.documents.map((doc: any) => {
        tags.push(doc.tag);
      });
      setAllTags(tags);
      setDownShiftMenu(tags);
    } catch (error: any) {
      if (error.response && error.response.data)
        console.error("Error fetching books: ", error);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    const file = event.target.files ? event.target.files[0] : null;
    if (file) {
      setFileName(file.name);
      setFormData({
        ...formData,
        file: files ? files[0] : null,
        fileName: file.name,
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
    // data.append("outputFormat", formData.outputFormat);
    data.append("tag", formData.tag);
    data.append("output_format", formData.outputFormat);
    if (formData.file) {
      data.append("file", formData.file);
    }

    // API call
    console.log("Form data:", formData);
    const url = ADD_DOC_FILE;

    makeAuthenticatedPostForFile(url, data)
      .then((response) => {
        console.log(response);
      })
      .catch((error) => console.log(error));
    console.log("post successful");
    navigate("/docaccess/uploading");
  };

  //use Effects

  useEffect(() => {
    const isNotDirty = formData.outputFormat !== "" && formData.file != null;
    setIsDirty(!isNotDirty);
  }, [formData]);

  useEffect(() => {
    fetchDocs();
  }, []);

  return (
    <>
      <form
        className="doc-form upload-doc-form"
        onSubmit={handleSubmit}
        aria-live="polite"
      >
        {fileName !== "" && (
          <div
            role="alert"
            aria-live="polite"
            className="d-flex w-[90%] doc-upload-alert mb-5"
          >
            <p>Document Uploaded Successfully!</p>
          </div>
        )}
        <div className="mb-3 input-div">
          <h2 id="formFileLabel" className="form-label">
            {formData.file === null ? "Document Upload" : "Document Uploaded"}
          </h2>
          <p>Add your documents here</p>
          <section
            tabIndex={0}
            className="upload-input-container"
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            aria-label="Drag and drop your file here or click to browse"
            aria-live="polite"
          >
            <img src={uploadImg} alt="" />
            <p style={{ fontSize: "1rem" }}>
              Drag your file to start uploading
            </p>
            <p className="sr-only">OR</p>
            <img src={or} alt="" />
            <input
              aria-label="Upload file"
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
            <button 
            className="upload-button" 
            type="button"
            onClick={() => document?.getElementById('formFile')?.click()}
            >
              {fileName === "" ? "Browse files" : "Change File"}
            </button>
            <p
              className="filename"
              style={{ fontSize: "0.75rem", padding: "0", margin: "0" }}
            >
              {fileName}
            </p>
          </section>
          <p>Supported Input Formats: PDF. Max file size limit - 300 MB</p>
        </div>
        <div className="input-container">
          <div className="mb-3 input-div half-width">
            <label htmlFor="tagW">
              <h2 id="tag" className="form-label">
                Tag (Optional)
              </h2>
            </label>
            <div className="tag-dropdown" aria-live="off">
              <label htmlFor="tagSuggestions">
                <p id="tagInstructions">
                  Choose existing tag or create new tag for this request by
                  typing new value
                </p>
              </label>
              <div
                className="downshift-div dropdown"
                role="combobox"
                aria-haspopup="listbox"
                aria-owns={isDropdownOpen ? "downshift-35-menu" : undefined}
                aria-expanded={isDropdownOpen}
                aria-controls="downshift-35-menu"
              >
                <input
                  ref={inputRef}
                  className="downshift-input form-control input-4"
                  id="tag"
                  aria-autocomplete="list"
                  aria-controls={isDropdownOpen ? "downshift-35-menu" : undefined}
                  aria-labelledby="downshift-35-label"
                  name="tag"
                  placeholder="Select Tag"
                  value={formData.tag}
                  onChange={handleChange}
                  onFocus={onInputFocus}
                  onBlur={onInputBlur}
                />
                <button
                  className={`downshift-toggle-button ${
                    isDropdownOpen ? "show" : ""
                  }`}
                  type="button"
                  // onClick={toggleInputFocus}
                  aria-expanded={isDropdownOpen}
                  aria-label={isDropdownOpen ? "Close tag options" : "Open tag options"}
                  title={isDropdownOpen ? "Close tag options" : "Open tag options"}

                  // data-bs-toggle="dropdown"
                  onClick={toggleTagInputFocus}
                >
                  <img src={downArrow} alt={isDropdownOpen ? "Close tag options" : "Open tag options"} />
                </button>
                <div className="dropdown">
                  {isDropdownOpen && downshiftMenu.length && (
                    <ul id="downshift-35-menu" className="dropdown-menuu" role="listbox">
                      {downshiftMenu.map((li, index) => {
                        return (
                          <li
                            className="downshift-item dropdown-item"
                            role="option"
                            aria-selected="false"
                            id="downshift-35-item-0"
                            style={{}}
                            key={index}
                            onClick={() => handleDropdownItemClick(li)}
                          >
                            {li}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mb-3 input-div half-width">
            <h2 id="output-format" className="form-label">
              Select output format *
            </h2>
            <select
              style={{ marginTop: "2.8rem", borderRadius: "12px" }}
              className="form-control input-3"
              id="output-format"
              name="outputFormat"
              aria-label="Select output format"
              value={formData.outputFormat}
              onChange={handleChange}
              aria-labelledby="output-format"
              required
              aria-required="true"
            >
              <option value="" disabled hidden>
                Select output format
              </option>
              {/* <option value="HTML">HTML</option> */}
              <option value="DOCX">DOCX</option>
            </select>
            {formData.outputFormat === "" && (
              <p role="alert" className="sr-only">
                Output format is mandatory.
              </p>
            )}
          </div>
        </div>
      </form>
      <div
        style={{ width: "100%", paddingTop: "2rem" }}
        className="d-flex items-center justify-center"
      >
        <button
        tabIndex={0}
          type="submit"
          className="doc-submit"
          disabled={isDirty}
          aria-disabled={isDirty}
          // onSubmit={handleSubmit}
          onClick={handleSubmit}
        >
          Convert a Document
        </button>
        {isDirty && (
          <p
            id="disabledReason"
            style={{ fontSize: "0.75rem" }}
            className="sr-only"
            tabIndex={0}
          >
            Please fill out all required fields to enable the button.
          </p>
        )}
      </div>
    </>
  );
};

export default DocAccessibilityForm;
