const questions = [
  [
    "What does HPLC separate?",
    "Mixture components travel at different rates because they interact differently with the mobile and stationary phases."
  ],
  [
    "What makes a method reversed phase?",
    "The stationary phase is less polar than the mobile phase. Hydrophobic compounds often show stronger retention."
  ],
  [
    "Describe the flow path.",
    "Solvent reservoir, pump, injector, column, detector and waste. The data system records the signal."
  ],
  [
    "What does a binary pump do?",
    "It delivers two solvent streams in controlled proportions, allowing composition changes during a run."
  ],
  [
    "What are load and inject?",
    "Load fills the sample loop. Inject puts that loop into the mobile phase flow path."
  ],
  [
    "Which instrument did you use?",
    "Describe your own experience. Distinguish tasks you performed from those you observed or studied."
  ],
  [
    "Isocratic or gradient?",
    "An isocratic run keeps solvent composition fixed. A gradient varies it over time."
  ],
  [
    "What is retention time?",
    "Time from injection to the peak maximum. Matching times alone cannot conclusively identify a compound."
  ],
  [
    "What is peak area?",
    "The integrated detector response over a peak. Quantitation needs a suitable calibration or reference standard."
  ],
  [
    "Why use a blank?",
    "It helps reveal signals from solvents, the preparation process or carryover rather than the analyte."
  ],
  [
    "What is resolution?",
    "A measure of how well adjacent peaks separate relative to their widths."
  ],
  [
    "What does plate count indicate?",
    "Column efficiency for a given peak under specified conditions. More plates usually mean narrower relative peaks."
  ],
  [
    "What is tailing?",
    "A peak with an extended trailing edge. Possible causes include secondary interactions and inappropriate conditions."
  ],
  [
    "What is fronting?",
    "A peak extends on its leading edge. Column overload is one possible explanation."
  ],
  [
    "Why might retention shift?",
    "Changes in flow, mobile phase, column temperature or equilibration can change retention."
  ],
  [
    "What might cause a noisy baseline?",
    "Bubbles, contamination or detector instability. Check the blank, logs and instrument status before concluding."
  ],
  [
    "What can cause high pressure?",
    "A restriction or higher solvent viscosity. Follow the safe shutdown procedure; never loosen pressurised connections."
  ],
  [
    "What is carryover?",
    "Material from an earlier injection appears in a later run. A blank after a standard can reveal it."
  ],
  [
    "Why might replicate areas vary?",
    "Injection variability, sample instability or integration differences. Preserve all runs and check the records."
  ],
  [
    "What if system suitability fails?",
    "Do not report affected results as valid. Preserve the data, notify the responsible person and follow the procedure."
  ],
  [
    "Assay versus potency?",
    "An assay measures a specified attribute, often content. Potency expresses strength or activity relative to a standard. Use the product definition."
  ],
  [
    "Development versus validation?",
    "Development selects suitable conditions. Validation shows the procedure performs adequately for its intended use."
  ],
  [
    "What is accuracy?",
    "Closeness to an accepted reference value. Recovery studies are one way to assess it."
  ],
  [
    "What is precision?",
    "Agreement among replicate measurements under defined conditions. Precise results can still be biased."
  ],
  [
    "What is specificity?",
    "Ability to measure the target without unacceptable interference from other components."
  ],
  [
    "What is repeatability?",
    "Precision over a short interval under the same operating conditions."
  ],
  [
    "What is intermediate precision?",
    "Within-laboratory precision across changes such as analysts, days or equipment."
  ],
  [
    "What is robustness?",
    "How reliably the method performs under small deliberate changes in relevant parameters."
  ],
  [
    "What is the reportable range?",
    "The span of results over which the procedure has suitable performance, including accuracy and precision."
  ],
  [
    "Detection versus quantitation limit?",
    "The detection limit concerns detecting an analyte. The quantitation limit requires suitable quantitative performance."
  ],
  [
    "Gross 12.583 g, tare 12.463 g. Net?",
    "12.583 - 12.463 = 0.120 g = 120 mg."
  ],
  [
    "Convert 0.025 g to micrograms.",
    "0.025 x 1,000,000 = 25,000 micrograms."
  ],
  [
    "What is 50 mg in 100 mL final volume?",
    "50 / 100 = 0.50 mg/mL, or 500 micrograms/mL."
  ],
  [
    "Dilute 1 mg/mL to 0.1 mg/mL in 50 mL. Stock volume?",
    "C1 V1 = C2 V2. V1 = 0.1 x 50 / 1 = 5 mL. Make up to 50 mL final volume."
  ],
  [
    "What is 2% w/v in mg/mL?",
    "2 g per 100 mL = 2,000 mg / 100 mL = 20 mg/mL."
  ],
  [
    "Found 49.5 mg against 50 mg claim. Percent?",
    "49.5 / 50 x 100 = 99.0%, assuming the same basis."
  ],
  [
    "Mean 200, standard deviation 1.2. RSD?",
    "100 x 1.2 / 200 = 0.60%. Compare against the approved criterion."
  ],
  [
    "Added 10 mg, net increase 9.8 mg. Recovery?",
    "9.8 / 10 x 100 = 98%. Use the increase above the original amount."
  ],
  [
    "How much 98% standard contains 49 mg pure material?",
    "49 / 0.98 = 50 mg, assuming no other corrections."
  ],
  [
    "What is the minimum weight of a balance?",
    "It depends on repeatability and permitted uncertainty. Use the qualified minimum, not just the displayed decimal places."
  ],
  [
    "What does UV-Vis measure?",
    "Absorption of ultraviolet or visible light by a sample at selected wavelengths."
  ],
  [
    "State Beer-Lambert law.",
    "A = epsilon x path length x concentration within the applicable range and conditions."
  ],
  [
    "Why quartz for UV?",
    "Quartz transmits much of the UV region where ordinary glass absorbs."
  ],
  [
    "What is lambda max?",
    "The wavelength of maximum absorbance for a specified band under stated conditions."
  ],
  [
    "What is a typical UV-visible range?",
    "Roughly 200-400 nm for UV and 400-700 nm for visible light. Instrument coverage varies."
  ],
  [
    "Why blank the instrument?",
    "To account for the background from the solvent, cell and other blank constituents."
  ],
  [
    "How did you use Excel?",
    "Describe your own experience. Distinguish tasks you performed from those you observed or studied."
  ],
  [
    "Is a high R-squared enough?",
    "No. Inspect residuals, range, bias and the suitability of the calibration model."
  ],
  [
    "What is TLC Rf?",
    "Distance moved by the spot centre divided by distance moved by the solvent front from the same origin."
  ],
  [
    "Spot 3 cm, front 5 cm. Rf?",
    "3 / 5 = 0.60, dimensionless. Compare only under similar conditions."
  ],
  [
    "What does FTIR reveal?",
    "Absorption bands associated with molecular vibrations can support functional group assignments."
  ],
  [
    "What is a typical mid-IR range?",
    "Approximately 4,000 to 400 inverse centimetres. Check the actual recorded range."
  ],
  [
    "What is the fingerprint region?",
    "Often about 1,500 to 500 inverse centimetres. Its pattern helps compare a sample with a reference."
  ],
  [
    "What range should you quote for NMR?",
    "Clarify the nucleus and units. Many organic proton signals occur around 0-12 ppm; signals outside this range exist."
  ],
  [
    "What about carbon-13 NMR?",
    "Many organic carbon signals fall around 0-220 ppm. Chemical shift in ppm is not spectrometer frequency in MHz."
  ],
  [
    "What is chemical shift?",
    "A resonance position relative to a reference, normalised by spectrometer frequency and expressed in ppm."
  ],
  [
    "What does mass spectrometry measure?",
    "Mass-to-charge ratio of ions, often reported as m/z, and their relative abundance."
  ],
  [
    "What does LC-HRMS/MS add?",
    "Chromatographic separation, accurate mass and fragment evidence support tentative compound assignments."
  ],
  [
    "Does accurate mass prove structure?",
    "No. Isomers can have the same exact mass. Additional evidence or comparison with a standard may be needed."
  ],
  [
    "Did you operate LC-HRMS/MS?",
    "Describe your own experience. Distinguish tasks you performed from those you observed or studied."
  ],
  [
    "What is polarimetry?",
    "Measurement of the rotation of plane-polarised light by an optically active sample."
  ],
  [
    "What affects observed rotation?",
    "Path length, concentration, wavelength, temperature and solvent. Report the conditions."
  ],
  [
    "Calculate specific rotation for +2 degrees, 1 dm and 0.1 g/mL.",
    "Using concentration in g/mL: +2 / (1 x 0.1) = +20 in the corresponding specific rotation units."
  ],
  [
    "Endpoint versus equivalence point?",
    "The endpoint is the observed signal. Equivalence is the stoichiometric reaction point. They can differ slightly."
  ],
  [
    "What is a primary standard?",
    "A substance of established purity and stability suitable for accurately establishing an amount of substance."
  ],
  [
    "Why standardise a titrant?",
    "To determine its actual concentration rather than relying only on the nominal preparation."
  ],
  [
    "What is a blank titration?",
    "A determination without analyte to measure background reagent consumption where the method requires correction."
  ],
  [
    "How many mmol in 20 mL of 0.1 mol/L titrant?",
    "0.020 L x 0.1 mol/L = 0.002 mol = 2 mmol. Use reaction stoichiometry for the analyte."
  ],
  [
    "How is an indicator selected?",
    "Its transition must correspond closely to the endpoint region of the specified titration."
  ],
  [
    "Disintegration versus dissolution?",
    "Disintegration measures physical breakup. Dissolution measures drug release into a specified medium over time."
  ],
  [
    "QA versus QC?",
    "QA focuses on systems that build quality into work. QC tests materials and products against specifications."
  ],
  [
    "What is GMP?",
    "Good Manufacturing Practice establishes controls for consistent production and testing to required standards."
  ],
  [
    "What is an SOP?",
    "An approved procedure describing how to perform a defined activity consistently."
  ],
  [
    "What is a specification?",
    "Tests, references to procedures and acceptance criteria that define required quality."
  ],
  [
    "What is a deviation?",
    "A departure from an approved instruction or expected condition. Record and escalate it promptly."
  ],
  [
    "What is CAPA?",
    "Corrective action addresses causes of a detected problem; preventive action addresses potential problems."
  ],
  [
    "How do you check CAPA effectiveness?",
    "Define measurable evidence and review whether the original problem recurs within an appropriate period."
  ],
  [
    "What is change control?",
    "Formal evaluation, approval, implementation and review of a proposed change and its quality impact."
  ],
  [
    "OOS versus OOT?",
    "Out of specification fails a criterion. Out of trend departs from expected behaviour and may still meet limits."
  ],
  [
    "What if an assay is OOS?",
    "Keep the original result and records, report it and follow the investigation procedure. Do not retest until it passes."
  ],
  [
    "Expand ALCOA.",
    "Attributable, legible, contemporaneous, original and accurate."
  ],
  [
    "What does the plus add?",
    "Complete, consistent, enduring and available across the record lifecycle."
  ],
  [
    "What is a contemporaneous entry?",
    "Recording an activity when it happens rather than reconstructing it later."
  ],
  [
    "How do you correct a paper entry?",
    "Keep the original readable, enter the correction, identify and date it, and give the reason as required by the SOP."
  ],
  [
    "What is an audit trail?",
    "A secure time-stamped history of relevant actions and changes to electronic records."
  ],
  [
    "Why retain raw data?",
    "It allows reconstruction and review of how a reported result was obtained, including relevant metadata."
  ],
  [
    "What is a controlled copy?",
    "An authorised version subject to distribution and revision controls to prevent obsolete instructions being used."
  ],
  [
    "Calibration versus qualification?",
    "Calibration relates readings to reference values. Qualification documents suitability of equipment for intended use."
  ],
  [
    "What if calibration is overdue?",
    "Do not use the instrument. Notify the responsible person and follow the procedure for status and impact assessment."
  ],
  [
    "What is a batch record?",
    "Traceable documentation of manufacturing and control activities for a specific batch."
  ],
  [
    "What is an API?",
    "An active pharmaceutical ingredient provides the intended pharmacological activity or other direct effect."
  ],
  [
    "What are the steps for an API?",
    "Clarify whether they mean testing or manufacturing. At a quality level: material checks, controlled processing, in-process checks, final testing, review and release."
  ]
];
