export const recommendationAlgo = async (user: any, dataset: any) => {
  if (user.SOC && user.SOC.soc_code) {
    // User data extraction
    let primaryCode = user.SOC.soc_code.replace("-", "").split(".")[0];
    let alternateCodes = (user.SOC.alternate_soc_codes || []).map(
      (code: string) => code.replace("-", "").split(".")[0]
    );
    let primaryPrefixTwo = primaryCode.slice(0, 2);
    let alternatePrefixesTwo = alternateCodes.map((code: string) =>
      code.slice(0, 2)
    );

    // Helper functions for SOC code matching
    const matchesPrimaryCode = (socCode: string) => socCode === primaryCode;
    const matchesAlternateCode = (socCode: string) =>
      alternateCodes.includes(socCode);
    const matchesPrimaryPrefixFive = (socCode: string) =>
      [primaryCode, ...alternateCodes].some((userCode) =>
        socCode.startsWith(userCode.slice(0, 5))
      );
    const matchesPrimaryPrefixThree = (socCode: string) =>
      [primaryCode, ...alternateCodes].some((userCode) =>
        socCode.startsWith(userCode.slice(0, 3))
      );
    const matchesPrimaryPrefixTwo = (socCode: string) =>
      [primaryPrefixTwo, ...alternatePrefixesTwo].some((prefix) =>
        socCode.startsWith(prefix)
      );

    // Enhancing dataset with match level
    // Enhancing dataset with match level
    const enhancedDataset = dataset
      .filter(
        (dataEntry: { SOC: any }) =>
          dataEntry.SOC &&
          dataEntry.SOC.soc_code &&
          dataEntry.SOC.soc_code !== "null"
      ) // Skip jobs with "null"
      .map((dataEntry: { SOC: { soc_code: string }; _doc: any }) => {
        let matchLevel = 0;

        // Extract the SOC code from the data entry (use the correct path to SOC code in your schema)
        const dataEntrySocCode = dataEntry.SOC.soc_code
          .split(".")[0]
          .replace("-", "");
        const dataEntryPrefixTwo = dataEntrySocCode.slice(0, 2);

        // Determine the match level based on various criteria
        if (matchesPrimaryCode(dataEntrySocCode)) {
          matchLevel = 4;
        } else if (matchesAlternateCode(dataEntrySocCode)) {
          matchLevel = 3;
        } else if (matchesPrimaryPrefixFive(dataEntrySocCode)) {
          matchLevel = 2;
        } else if (matchesPrimaryPrefixThree(dataEntrySocCode)) {
          matchLevel = 1;
        } else if (matchesPrimaryPrefixTwo(dataEntryPrefixTwo)) {
          matchLevel = 0;
        }

        // Return the data entry enhanced with the match level
        return { ...dataEntry._doc, matchLevel };
      });

    // Sorting the enhanced dataset based on the match level
    const sortedDataset = enhancedDataset.sort(
      (a: { matchLevel: number }, b: { matchLevel: number }) =>
        b.matchLevel - a.matchLevel
    );

    return sortedDataset;
  } else return [];
};
