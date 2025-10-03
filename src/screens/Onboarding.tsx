import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import api from "../api/client";

type Treatment = {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
};
type Variant = {
  id: number;
  title: string;
  frequency_display?: string;
  recommended_time?: string;
  dosing_instructions?: string;
};
type Strength = { id: number; strength_value: number; strength_unit: string };
type Product = { id: number; brand_name: string; strengths: Strength[]; treatment: Treatment };

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 10,
        paddingHorizontal: 16,
        margin: 6,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: selected ? "#74b9ff" : "#e0e0e0",
        backgroundColor: selected ? "#74b9ff" : "#fff",
        shadowColor: selected ? "#74b9ff" : "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: selected ? 0.3 : 0.05,
        shadowRadius: 4,
        elevation: selected ? 3 : 1,
      }}
    >
      <Text style={{ color: selected ? "#fff" : "#666", fontWeight: selected ? "600" : "400", fontSize: 15 }}>
        {selected ? "✓ " : ""}
        {label}
      </Text>
    </Pressable>
  );
}

function TimePickerInput({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  // Expect value as "HH:MM" in 24-hour form or empty
  const [hour, setHour] = useState(() => {
    if (!value) return "09";
    return value.split(":")[0].padStart(2, "0");
  });
  const [minute, setMinute] = useState(() => {
    if (!value) return "00";
    return value.split(":")[1].padStart(2, "0");
  });
  const [period, setPeriod] = useState<"AM" | "PM">(() => {
    const h = parseInt(hour);
    return h >= 12 ? "PM" : "AM";
  });

  const updateTime = (h24Str: string, mStr: string) => {
    const hh = h24Str.padStart(2, "0");
    const mm = mStr.padStart(2, "0");
    onChange(`${hh}:${mm}`);
  };

  const setHourFrom12 = (h12Text: string, p: "AM" | "PM") => {
    // h12Text is 1..12; convert to 24
    const num = parseInt(h12Text) || 0;
    let h24 = num;
    if (p === "PM" && num !== 12) h24 = num + 12;
    if (p === "AM" && num === 12) h24 = 0;
    const h24Str = h24.toString().padStart(2, "0");
    setHour(h12Text.padStart(2, "0"));
    setPeriod(p);
    updateTime(h24Str, minute);
  };

  const setMinuteSafe = (mText: string) => {
    const num = parseInt(mText) || 0;
    const clamped = Math.max(0, Math.min(59, num)).toString().padStart(2, "0");
    setMinute(clamped);
    // compute 24-hour hour from current hour & period
    let numHour = parseInt(hour) || 9;
    if (period === "PM" && numHour !== 12) numHour += 12;
    if (period === "AM" && numHour === 12) numHour = 0;
    updateTime(numHour.toString().padStart(2, "0"), clamped);
  };

  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#f8f9fa", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#e0e0e0", gap: 8 }}>
      <TextInput
        value={hour}
        onChangeText={(text) => {
          // treat as 12-hour input for UX; clamp 1..12
          const num = parseInt(text) || 0;
          const clamped = Math.max(1, Math.min(12, num)).toString();
          setHour(clamped.padStart(2, "0"));
          setHourFrom12(clamped, period);
        }}
        keyboardType="number-pad"
        maxLength={2}
        style={{ flex: 1, backgroundColor: "#fff", padding: 12, borderRadius: 8, fontSize: 18, fontWeight: "600", textAlign: "center", borderWidth: 1, borderColor: "#e0e0e0" }}
      />
      <Text style={{ fontSize: 20, fontWeight: "700", color: "#666" }}>:</Text>
      <TextInput
        value={minute}
        onChangeText={(text) => setMinuteSafe(text)}
        keyboardType="number-pad"
        maxLength={2}
        style={{ flex: 1, backgroundColor: "#fff", padding: 12, borderRadius: 8, fontSize: 18, fontWeight: "600", textAlign: "center", borderWidth: 1, borderColor: "#e0e0e0" }}
      />
      <View style={{ flexDirection: "row", gap: 4 }}>
        <Pressable
          onPress={() => {
            setPeriod("AM");
            setHourFrom12(hour, "AM");
          }}
          style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: period === "AM" ? "#74b9ff" : "#fff", borderWidth: 1, borderColor: period === "AM" ? "#74b9ff" : "#e0e0e0" }}
        >
          <Text style={{ color: period === "AM" ? "#fff" : "#666", fontWeight: "600", fontSize: 14 }}>AM</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setPeriod("PM");
            setHourFrom12(hour, "PM");
          }}
          style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, backgroundColor: period === "PM" ? "#74b9ff" : "#fff", borderWidth: 1, borderColor: period === "PM" ? "#74b9ff" : "#e0e0e0" }}
        >
          <Text style={{ color: period === "PM" ? "#fff" : "#666", fontWeight: "600", fontSize: 14 }}>PM</Text>
        </Pressable>
      </View>
    </View>
  );
}

function DateTimePickerInput({ value, onChange }: { value: string; onChange: (datetime: string) => void }) {
  // expects "YYYY-MM-DD HH:MM" or empty
  const now = new Date();
  const parseOr = (str: string | undefined, fallback: string) => (str ? str : fallback);
  const initial = (() => {
    if (!value) {
      const y = now.getFullYear().toString();
      const m = (now.getMonth() + 1).toString().padStart(2, "0");
      const d = now.getDate().toString().padStart(2, "0");
      const h = "09";
      const min = "00";
      return `${y}-${m}-${d} ${h}:${min}`;
    }
    return value;
  })();

  const [year, setYear] = useState(initial.split("-")[0]);
  const [month, setMonth] = useState(initial.split("-")[1].slice(0, 2));
  const [day, setDay] = useState(initial.split("-")[2].split(" ")[0]);
  const [hour, setHour] = useState(initial.split(" ")[1].split(":")[0]);
  const [minute, setMinute] = useState(initial.split(" ")[1].split(":")[1]);

  const updateDateTime = (y: string, m: string, d: string, h: string, min: string) => {
    const yStr = y.padStart(4, "0");
    const mStr = m.padStart(2, "0");
    const dStr = d.padStart(2, "0");
    const hStr = h.padStart(2, "0");
    const minStr = min.padStart(2, "0");
    onChange(`${yStr}-${mStr}-${dStr} ${hStr}:${minStr}`);
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 8, backgroundColor: "#f8f9fa", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#e0e0e0" }}>
        <View style={{ flex: 2 }}>
          <Text style={{ fontSize: 11, color: "#666", marginBottom: 4, textAlign: "center" }}>Year</Text>
          <TextInput
            value={year}
            onChangeText={(text) => {
              const txt = text.replace(/[^0-9]/g, "").slice(0, 4);
              setYear(txt);
              updateDateTime(txt || year, month, day, hour, minute);
            }}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="YYYY"
            style={{ backgroundColor: "#fff", padding: 10, borderRadius: 8, fontSize: 16, fontWeight: "600", textAlign: "center", borderWidth: 1, borderColor: "#e0e0e0" }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: "#666", marginBottom: 4, textAlign: "center" }}>Month</Text>
          <TextInput
            value={month}
            onChangeText={(text) => {
              const num = parseInt(text) || 1;
              const clamped = Math.max(1, Math.min(12, num)).toString().padStart(2, "0");
              setMonth(clamped);
              updateDateTime(year, clamped, day, hour, minute);
            }}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="MM"
            style={{ backgroundColor: "#fff", padding: 10, borderRadius: 8, fontSize: 16, fontWeight: "600", textAlign: "center", borderWidth: 1, borderColor: "#e0e0e0" }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: "#666", marginBottom: 4, textAlign: "center" }}>Day</Text>
          <TextInput
            value={day}
            onChangeText={(text) => {
              const num = parseInt(text) || 1;
              const clamped = Math.max(1, Math.min(31, num)).toString().padStart(2, "0");
              setDay(clamped);
              updateDateTime(year, month, clamped, hour, minute);
            }}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="DD"
            style={{ backgroundColor: "#fff", padding: 10, borderRadius: 8, fontSize: 16, fontWeight: "600", textAlign: "center", borderWidth: 1, borderColor: "#e0e0e0" }}
          />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, backgroundColor: "#f8f9fa", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#e0e0e0" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: "#666", marginBottom: 4, textAlign: "center" }}>Hour</Text>
          <TextInput
            value={hour}
            onChangeText={(text) => {
              const num = parseInt(text) || 0;
              const clamped = Math.max(0, Math.min(23, num)).toString().padStart(2, "0");
              setHour(clamped);
              updateDateTime(year, month, day, clamped, minute);
            }}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="HH"
            style={{ backgroundColor: "#fff", padding: 10, borderRadius: 8, fontSize: 16, fontWeight: "600", textAlign: "center", borderWidth: 1, borderColor: "#e0e0e0" }}
          />
        </View>
        <Text style={{ fontSize: 20, fontWeight: "700", color: "#666", alignSelf: "flex-end", marginBottom: 10 }}>:</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 11, color: "#666", marginBottom: 4, textAlign: "center" }}>Minute</Text>
          <TextInput
            value={minute}
            onChangeText={(text) => {
              const num = parseInt(text) || 0;
              const clamped = Math.max(0, Math.min(59, num)).toString().padStart(2, "0");
              setMinute(clamped);
              updateDateTime(year, month, day, hour, clamped);
            }}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="MM"
            style={{ backgroundColor: "#fff", padding: 10, borderRadius: 8, fontSize: 16, fontWeight: "600", textAlign: "center", borderWidth: 1, borderColor: "#e0e0e0" }}
          />
        </View>
      </View>
    </View>
  );
}

export default function Onboarding({ navigation }: { navigation: any }) {
  // State
  const [selectedTreatments, setSelectedTreatments] = useState<number[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [selectedStrengths, setSelectedStrengths] = useState<number[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  
  // New form fields
  const [hasTakenBefore, setHasTakenBefore] = useState<boolean | null>(null);
  const [lastDoseTakenAt, setLastDoseTakenAt] = useState(""); // "YYYY-MM-DD HH:MM"

  const [plannedFirstDoseAt, setPlannedFirstDoseAt] = useState(""); // "YYYY-MM-DD HH:MM"
  const [reminderTime, setReminderTime] = useState("09:00"); // "HH:MM"
  const [reminderDay, setReminderDay] = useState(0); // 0=Monday, 6=Sunday
  const [customInterval, setCustomInterval] = useState("1"); // days

  // Queries
  const treatments = useQuery<Treatment[], Error>({
    queryKey: ["treatments"],
    queryFn: async () => {
      const res = await api.get("/catalog/treatments/");
      return res.data;
    },
  });

  const medications = useQuery<any[], Error>({
    queryKey: ["medications", selectedTreatments],
    queryFn: async () => {
      if (selectedTreatments.length === 0) return [];
      const res = await api.get("/catalog/medications/", { params: { treatments: selectedTreatments.join(",") } });
      return res.data;
    },
  });

  // Helpers
  function toggle(arr: number[], id: number) {
    return arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
  }

  const groupedProducts = useMemo(() => {
    if (!medications.data) return {};
    const groups: Record<string, Product[]> = {};
    for (const p of medications.data) {
      const group = (p.brand_name || "?").charAt(0).toUpperCase();
      if (!groups[group]) groups[group] = [];
      groups[group].push(p);
    }
    return groups;
  }, [medications.data]);

  const availableStrengths = useMemo(() => {
    if (!medications.data) return [] as { strength: Strength; product: Product }[];
    let strengths: { strength: Strength; product: Product }[] = [];
    for (const p of medications.data) {
      for (const s of p.strengths || []) {
        strengths.push({ strength: s, product: p });
      }
    }
    return strengths;
  }, [medications.data]);

  const selectedMedicationStrengths = useMemo(() => {
    if (!medications.data || selectedProducts.length === 0) return [];
    return medications.data
      .filter(med => selectedProducts.includes(med.id))
      .flatMap(med => Array.isArray(med.strengths) ? med.strengths : []);
  }, [medications.data, selectedProducts]);

  const selectedMedicationVariants = useMemo(() => {
    if (!medications.data || selectedProducts.length === 0 || selectedStrengths.length === 0) return [];
    return medications.data
      .filter(med => selectedProducts.includes(med.id))
      .flatMap(med => Array.isArray(med.strengths) ? med.strengths : [])
      .filter(strength => selectedStrengths.includes(strength.id))
      .flatMap(strength => Array.isArray(strength.variants) ? strength.variants : []);
  }, [medications.data, selectedProducts, selectedStrengths]);

  // Save handler (stub)
  async function save() {
    if (selectedTreatments.length === 0) {
      Alert.alert("Please select a treatment");
      return;
    }
    if (selectedProducts.length === 0) {
      Alert.alert("Please select a medication");
      return;
    }
    if (selectedStrengths.length === 0) {
      Alert.alert("Please select a strength");
      return;
    }
    if (selectedVariants.length === 0) {
      Alert.alert("Please select a variant");
      return;
    }
    if (hasTakenBefore === null) {
      Alert.alert("Please answer if you've taken this medication before");
      return;
    }
    setSaving(true);
    try {
      const selectedProductObj = medications.data?.find(med => med.id === selectedProducts[0]);
      const selectedStrengthObj = selectedMedicationStrengths.find(s => s.id === selectedStrengths[0]);
      const selectedVariantObj = selectedMedicationVariants.find(v => v.id === selectedVariants[0]);
      
      // Build plan name: medication + strength + variant
      const planName = `${selectedProductObj?.brand_name || "Medication"} ${selectedStrengthObj?.strength_value || ""}${selectedStrengthObj?.strength_unit || ""} ${selectedVariantObj?.title || ""}`.trim();
      
      const payload = {
        name: planName,
        route: "oral",
        dose_amount: selectedStrengthObj?.strength_value || 1.0,
        dose_unit: selectedStrengthObj?.strength_unit || "mg",
        schedule_type: "fixed",
        interval_days: 1,
        time_of_day: reminderTime + ":00",
        status: "active",
        
        // New fields based on your backend changes
        medication_id: selectedProducts[0],
        strength_id: selectedStrengths[0],
        variant_id: selectedVariants[0],
        
        // Conditional fields based on previous experience
        ...(hasTakenBefore && lastDoseTakenAt && {
          last_dose_taken_at: new Date(lastDoseTakenAt).toISOString(),
        }),
        ...(hasTakenBefore === false && plannedFirstDoseAt && {
          planned_first_dose_at: new Date(plannedFirstDoseAt).toISOString(),
        }),
        
        start_date: new Date().toISOString().slice(0, 10),
        notes: `Created from onboarding - Previous experience: ${hasTakenBefore ? 'Yes' : 'No'}`,
      };
      
      await api.post("/meds/plans/", payload);
      Alert.alert("Saved!", "Your treatment plan has been created.");
      if (navigation && typeof navigation.navigate === "function") navigation.navigate("Home");
    } catch (err) {
      Alert.alert("Error", "Failed to save plan. Please try again.");
    }
    setSaving(false);
  }

  // progress bar helper
  const progressColor = (step: number) => {
    if (step === 1) return "#74b9ff";
    if (step === 2 && selectedTreatments.length > 0) return "#74b9ff";
    if (step === 3 && selectedProducts.length > 0) return "#74b9ff";
    if (step === 4 && selectedStrengths.length > 0) return "#74b9ff";
    if (step === 5 && selectedVariants.length > 0) return "#74b9ff";
    if (step === 6 && hasTakenBefore !== null) return "#74b9ff";
    return "#e0e0e0";
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#f8f9fa" }}>
      <View style={{ padding: 20 }}>
        <View style={{ flexDirection: "row", gap: 4, marginBottom: 24 }}>
          {[1, 2, 3, 4, 5, 6].map((step) => (
            <View
              key={step}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: progressColor(step),
              }}
            />
          ))}
        </View>

        {/* Step 1 - Treatments */}
        <View style={{ backgroundColor: "#fff", padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: "#e0e0e0" }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#74b9ff", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>1</Text>
            </View>
            <Text style={{ fontSize: 20, fontWeight: "700", color: "#333" }}>Choose your treatments</Text>
          </View>

          {treatments.isLoading ? (
            <ActivityIndicator style={{ marginTop: 12 }} />
          ) : treatments.error ? (
            <Text style={{ color: "red", marginTop: 12 }}>Failed to load treatments.</Text>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {(treatments.data || []).map((t) => (
                <Chip key={t.id} label={t.name} selected={selectedTreatments.includes(t.id)} onPress={() => {
                  setSelectedTreatments([t.id]); // Only allow one treatment
                  // clear downstream selections when treatment changes
                  setSelectedProducts([]);
                  setSelectedStrengths([]);
                  setSelectedVariants([]);
                }} />
              ))}
            </View>
          )}
        </View>

        {/* Step 2 - Products */}
        {selectedTreatments.length > 0 && (
          <View style={{ backgroundColor: "#fff", padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: "#e0e0e0" }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#00b894", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>2</Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#333" }}>Select medications</Text>
            </View>

            {medications.isLoading ? (
              <ActivityIndicator style={{ marginTop: 12 }} />
            ) : medications.error ? (
              <Text style={{ color: "red", marginTop: 12 }}>Failed to load medications.</Text>
            ) : (
              Object.entries(groupedProducts).map(([group, items]) => (
                <View key={group} style={{ marginBottom: 12 }}>
                  <Text style={{ fontWeight: "600", marginBottom: 8, color: "#666", fontSize: 13 }}>{group.toUpperCase()}</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                    {items.map((product) => (
                      <Chip
                        key={product.id}
                        label={product.brand_name}
                        selected={selectedProducts.includes(product.id)}
                        onPress={() => {
                          setSelectedProducts([product.id]); // Only allow one product
                          // clear downstream selections when product changes
                          setSelectedStrengths([]);
                          setSelectedVariants([]);
                        }}
                      />
                    ))}
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Step 3 - Strengths */}
        {selectedProducts.length > 0 && (
          <View style={{ backgroundColor: "#fff", padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: "#e0e0e0" }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#fdcb6e", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>3</Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#333" }}>Select strength</Text>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {selectedMedicationStrengths.length === 0 ? (
                <Text style={{ color: "red", marginTop: 12 }}>No strengths available for selected medication(s).</Text>
              ) : (
                selectedMedicationStrengths.map(strength => {
                  if (!strength.id) return null; // skip if no id
                  const label = `${strength.strength_value ?? ""}${strength.strength_unit ?? ""}`;
                  return (
                    <Chip
                      key={strength.id}
                      label={label}
                      selected={selectedStrengths.includes(strength.id)}
                      onPress={() => {
                        setSelectedStrengths([strength.id]); // Only allow one strength
                        // clear variants when strength changes
                        setSelectedVariants([]);
                      }}
                    />
                  );
                })
              )}
            </View>
          </View>
        )}

        {/* Step 4 - Variants */}
        {selectedStrengths.length > 0 && (
          <View style={{ backgroundColor: "#fff", padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: "#e0e0e0" }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#a29bfe", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>4</Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#333" }}>Select variant</Text>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {selectedMedicationVariants.length === 0 ? (
                <Text style={{ color: "red", marginTop: 12 }}>No variants available for selected medication(s).</Text>
              ) : (
                selectedMedicationVariants.map(variant => {
                  if (!variant.id) return null; // skip if no id
                  return (
                    <Chip
                      key={variant.id}
                      label={variant.title}
                      selected={selectedVariants.includes(variant.id)}
                      onPress={() => setSelectedVariants([variant.id])} // Only allow one variant
                    />
                  );
                })
              )}
            </View>
          </View>
        )}

        {/* Step 5 - Previous Experience */}
        {selectedVariants.length > 0 && (
          <View style={{ backgroundColor: "#fff", padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: "#e0e0e0" }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#00b894", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>5</Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#333" }}>Previous Experience</Text>
            </View>

            <Text style={{ fontSize: 15, fontWeight: "600", marginBottom: 12, color: "#333" }}>Have you taken this medication before?</Text>
            <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
              <Pressable
                onPress={() => setHasTakenBefore(true)}
                style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 20, borderWidth: 2, borderColor: hasTakenBefore === true ? "#00b894" : "#e0e0e0", borderRadius: 12, backgroundColor: hasTakenBefore === true ? "#00b89410" : "#fff", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "600", color: hasTakenBefore === true ? "#00b894" : "#666", fontSize: 15 }}>Yes</Text>
              </Pressable>
              <Pressable
                onPress={() => setHasTakenBefore(false)}
                style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 20, borderWidth: 2, borderColor: hasTakenBefore === false ? "#00b894" : "#e0e0e0", borderRadius: 12, backgroundColor: hasTakenBefore === false ? "#00b89410" : "#fff", alignItems: "center" }}
              >
                <Text style={{ fontWeight: "600", color: hasTakenBefore === false ? "#00b894" : "#666", fontSize: 15 }}>No</Text>
              </Pressable>
            </View>

            {hasTakenBefore === true && (
              <View style={{ marginBottom: 20 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", marginBottom: 12, color: "#333" }}>When did you last take this medication?</Text>
                <DateTimePickerInput value={lastDoseTakenAt} onChange={setLastDoseTakenAt} />
                

              </View>
            )}

            {hasTakenBefore === false && (
              <View style={{ marginBottom: 20 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", marginBottom: 12, color: "#333" }}>When do you plan to take your first dose?</Text>
                <DateTimePickerInput value={plannedFirstDoseAt} onChange={setPlannedFirstDoseAt} />
              </View>
            )}
          </View>
        )}

        {/* Step 6 - Schedule */}
        {hasTakenBefore !== null && (
          <View style={{ backgroundColor: "#fff", padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: "#e0e0e0" }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: "#74b9ff", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>6</Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#333" }}>Schedule & Reminders</Text>
            </View>

            {/* Based on medication frequency - for now using daily as example */}
            <Text style={{ fontSize: 15, fontWeight: "600", marginBottom: 12, color: "#333" }}>What time each day do you want to be reminded?</Text>
            <TimePickerInput value={reminderTime} onChange={setReminderTime} />

            <Pressable
              onPress={save}
              disabled={saving}
              style={{ paddingVertical: 18, paddingHorizontal: 32, borderRadius: 12, backgroundColor: saving ? "#ddd" : "#74b9ff", alignItems: "center", shadowColor: "#74b9ff", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4, marginTop: 20 }}
            >
              {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={{ color: "#fff", fontWeight: "700", fontSize: 18 }}>Save & Create Plans</Text>}
            </Pressable>
          </View>
        )}

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}
