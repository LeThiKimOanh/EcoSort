// import React from "react";

// import { View, Text, TouchableOpacity } from "react-native";

// import { Ionicons, Feather } from "@expo/vector-icons";

// import styles from "@/styles/home.styles";

// interface Props {
//   guides?: any[];
// }

// const mockGuides = [
//   {
//     id: 1,

//     title: "Cách quét rác",

//     description: "Chụp ảnh để AI nhận diện và phân loại rác.",
//   },

//   {
//     id: 2,

//     title: "Đặt lịch thu gom",

//     description: "Đăng bài để người thu gom đến tận nơi.",
//   },
// ];

// export default function QuickGuide({ guides = mockGuides }: Props) {
//   const guideData = guides.length > 0 ? guides : mockGuides;

//   return (
//     <View style={styles.sectionContainer}>
//       <Text style={styles.sectionTitleSmall}>HƯỚNG DẪN NHANH</Text>

//       <View style={styles.guideRow}>
//         {guideData.map((item, index) => (
//           <TouchableOpacity
//             key={index}
//             style={styles.guideCard}
//             activeOpacity={0.9}
//           >
//             <View
//               style={[
//                 styles.iconBox,

//                 {
//                   backgroundColor: index % 2 === 0 ? "#E4F5ED" : "#E4F0FF",
//                 },
//               ]}
//             >
//               {index % 2 === 0 ? (
//                 <Ionicons name="scan" size={20} color="#0A704F" />
//               ) : (
//                 <Feather name="truck" size={20} color="#0066FF" />
//               )}
//             </View>

//             <Text style={styles.guideCardTitle}>{item.title}</Text>

//             <Text style={styles.guideCardDesc}>
//               {item.description || "Hướng dẫn sử dụng hệ thống"}
//             </Text>
//           </TouchableOpacity>
//         ))}
//       </View>
//     </View>
//   );
// }
