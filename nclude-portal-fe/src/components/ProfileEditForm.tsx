import React, { useState, useEffect, ChangeEvent, useRef } from "react";
import "./component.css";
import {
  ADD_DOC_FILE,
  GET_ALL_ACCESSIBLE_DOCS,
  PATCH_USER_INFO,
} from "../utils/constants";
import {
  makeAuthenticatedGet,
  makeAuthenticatedPatchForFile,
  makeAuthenticatedPostForFile,
} from "../utils/fetchUtils";
import { useNavigate } from "react-router-dom";
import { Bounce, ToastContainer, toast } from "react-toastify";
import { DocData } from "../utils/types";
import uploadImg from "../assets/upload-img.svg";
import or from "../assets/or.svg";
import downArrow from "../assets/down-arrow.svg";
import useWindowWidth from "../utils/windowWidth";

// Define the type for form data
type FormDataType = {
  profileInformation: string;
  name: string;
  phoneNumber: string;
  email: string;
  resume: File | null; // Allow File or null
  social: string[];
};

const EditProfileForm = (props: any) => {
  const navigate = useNavigate();

  const inputRef = useRef<HTMLInputElement>(null);

  // react states
  const [formData, setFormData] = useState<FormDataType>({
    profileInformation: "",
    name: "",
    phoneNumber: "",
    email: "",
    resume: null,
    social: ["", ""], // Default with two social links
  });
  const [isDirty, setIsDirty] = useState(false);

  // const handleOptionChange = (event: any) => {
  //   setSelectedOption(event.target.value);
  //   handleChange(event);
  // };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  // Handle resume file input
  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData((prev) => ({
      ...prev,
      resume: file, // Update the resume field with the selected file
    }));
  };

  // Handle input change for individual fields
  const handleSocialChange = (index: any, value: any) => {
    const updatedSocial = [...formData.social];
    updatedSocial[index] = value;
    setFormData({ ...formData, social: updatedSocial });
  };

  // Add a new input field
  const addSocialInput = () => {
    if (formData.social.length >= 3) {
      alert("You can add a maximum of 3 social links.");
      return;
    }
    setFormData({ ...formData, social: [...formData.social, ""] });
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log(formData);
    // Process form data
    const formDataToSubmit = new FormData();
    formDataToSubmit.append("profileInfo", formData.profileInformation);
    formDataToSubmit.append("userName", formData.name);
    formDataToSubmit.append("phoneNumber", formData.phoneNumber);
    formDataToSubmit.append("email", formData.email);
    if (formData.resume) {
      formDataToSubmit.append("file", formData.resume);
    }
    // Append social as a JSON string
    formDataToSubmit.append("social", JSON.stringify(formData.social));

    // Example: Sending data to an API
    console.log("Form Data:", formDataToSubmit);

    makeAuthenticatedPatchForFile(PATCH_USER_INFO, formDataToSubmit)
      .then((response) => {
        console.log(response);
        navigate('/profile');
      })
      .catch((error) => console.log(error));
    // fetch('/api/submit-form', {
    //   method: 'POST',
    //   body: formDataToSubmit,
    // })
    //   .then(response => response.json())
    //   .then(data => console.log('Success:', data))
    //   .catch(error => console.error('Error:', error));
  };

  //use Effects

  useEffect(() => {}, [formData]);

  useEffect(() => {
    if (props.userDetails) {
      setFormData({
        ...formData,
        profileInformation: props.userDetails.profileInfo,
        name: props.userDetails?.userName,
        phoneNumber: props.userDetails?.phoneNumber,
        email: props.userDetails?.email,
        social: [props.userDetails.social[0]?props.userDetails.social[0]:"",props.userDetails.social[1]?props.userDetails.social[1]:""], // Default with two social links
      });
    }
  }, [props]);

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <>
      <form
        className="doc-form profile-form"
        onSubmit={handleSubmit}
        aria-live="polite"
        id="myForm"
      >
        <div
          className="input-container"
          style={{ width: isMobile ? "90%" : "46%" }}
        >
          <div className="mb-3 input-div input-div-10">
            <h2 id="output-format" className="form-label">
              Profile Information
            </h2>
            <textarea
              style={{ marginTop: "1rem" }}
              className="form-control input-5"
              id="output-format"
              name="profileInformation"
              aria-label="profile information"
              value={formData.profileInformation}
              aria-labelledby="profile information"
              placeholder="Write a short para here..."
              rows={7}
              onChange={handleChange}
            ></textarea>
          </div>
        </div>
        <div
          className="input-container"
          style={{ width: isMobile ? "90%" : "46%" }}
        >
          <div className="mb-3 input-div input-div-10">
            <h2 id="output-format" className="form-label">
              Full name
            </h2>
            <input
              style={{ marginTop: "1rem" }}
              className="form-control input-5"
              id="output-format"
              name="name"
              aria-label="name"
              value={formData.name}
              aria-labelledby="name"
              placeholder="your name"
              onChange={handleChange}
            ></input>
          </div>
        </div>
        <div
          className="input-container"
          style={{ width: isMobile ? "90%" : "46%" }}
        >
          <div className="mb-3 input-div input-div-10">
            <h2 id="output-format" className="form-label">
              Mobile
            </h2>
            <input
              style={{ marginTop: "1rem" }}
              className="form-control input-5"
              id="output-format"
              name="phoneNumber"
              aria-label="phone Number"
              value={formData.phoneNumber}
              aria-labelledby="mobile"
              placeholder="phone number"
              onChange={handleChange}
            ></input>
          </div>
        </div>
        <div
          className="input-container"
          style={{ width: isMobile ? "90%" : "46%" }}
        >
          <div className="mb-3 input-div input-div-10">
            <h2 id="output-format" className="form-label">
              Resume
            </h2>
            <input
              style={{ marginTop: "1rem" }}
              className="form-control input-5"
              id="output-format"
              type="file"
              name="resume"
              aria-label="resume"
              onChange={handleResumeChange}
              aria-labelledby="resume"
              placeholder="resume"
              accept=".pdf"
            ></input>
          </div>
        </div>
        <div
          className="input-container"
          style={{ width: isMobile ? "90%" : "46%" }}
        >
          <div className="mb-3 input-div input-div-10">
            <h2 id="output-format" className="form-label">
              Email
            </h2>
            <input
              style={{ marginTop: "1rem" }}
              className="form-control input-5"
              id="output-format"
              name="email"
              aria-label="email"
              value={formData.email}
              aria-labelledby="email"
              placeholder="email"
              onChange={handleChange}
            ></input>
          </div>
        </div>
        <div
          className="input-container"
          style={{ width: isMobile ? "90%" : "46%", gap: "0.2rem" }}
        >
          <h2 id="output-format" className="form-label">
            Social Media
          </h2>

          {/* Render dynamic input fields */}
          {formData.social.map((socialLink: any, index: any) => (
            <div key={index} className="mb-0 input-div">
              <input
                style={{ marginTop: "1rem" }}
                className="form-control input-5"
                id={`social-input-${index}`}
                name={`social-media-${index}`}
                aria-label={`social media ${index}`}
                value={socialLink}
                placeholder={
                  index === 0
                    ? "LinkedIn"
                    : index === 1
                    ? "Twitter"
                    : "Social link"
                }
                onChange={(e) => handleSocialChange(index, e.target.value)}
              />
            </div>
          ))}

          {/* Button to add new input */}
          <button
            type="button"
            className="btn add-social"
            onClick={addSocialInput}
            style={{ marginTop: "1rem" }}
          >
            Add more
          </button>
        </div>
      </form>
      <div
        style={{ width: "100%", paddingTop: "2rem" }}
        className="d-flex items-center justify-center"
      >
        <button
          type="submit"
          className="doc-submit"
          disabled={isDirty}
          form="myForm"
        >
          Update
        </button>
      </div>
    </>
  );
};

export default EditProfileForm;
