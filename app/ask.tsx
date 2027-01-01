import { useEffect, useRef, useState } from "react";
import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { guidedResponse, previewQuestions, type Mood } from "../Lib/jbink";
type Message = { from: "guest" | "jbink"; text: string; mood?: Mood };
const choices: {label:string;mood:Mood}[] = [
 {label:"Something fruity",mood:"fruity"},
 {label:"Something bold",mood:"bold"},
 {label:"Something balanced",mood:"balanced"},
 {label:"Surprise me",mood:"surprise"}
];

export function ErrorBoundary({error,retry}:{error:Error;retry:()=>void}) {
 return <View style={styles.page}><Text style={styles.title}>J.Bink's chat needs attention</Text>
 <Text style={styles.copy}>{error?.message || "Unable to load the chat."}</Text>
 <Pressable onPress={retry} style={styles.button}><Text style={styles.buttonText}>TRY AGAIN</Text></Pressable>
 <Link href="/home" style={styles.link}>RETURN TO THE BAR</Link></View>;
}

export default function Ask() {
 const [draft,setDraft]=useState("");
 const [messages,setMessages]=useState<Message[]>([]);
 const [used,setUsed]=useState(0);
 const [ready,setReady]=useState(false);
 const count=useRef(0);
 const input=useRef<TextInput>(null);
 useEffect(()=>{ try { const n=Number(globalThis.localStorage?.getItem("barchemy.preview.responses.v1") || 0); count.current=Number.isFinite(n)?Math.min(10,Math.max(0,Math.floor(n))):0; } catch {} setUsed(count.current); setReady(true); },[]);
 function send() {
   const text=draft.trim();
   if(!text || !ready || count.current>=10)return;
   const previousMood=[...messages].reverse().find(item=>item.from==="jbink"&&item.mood)?.mood;
   const {response,mood}=guidedResponse(text,previousMood);
   setMessages(previous=>[...previous.slice(-18),{from:"guest",text},{from:"jbink",text:response,mood}]);
   count.current+=1;
   setUsed(count.current);
   try { globalThis.localStorage?.setItem("barchemy.preview.responses.v1",String(count.current)); } catch {}
   setDraft("");
 }
 return <ScrollView style={styles.page} contentContainerStyle={styles.content}>
   <Link href="/home" style={styles.link}>← J.BINK'S BAR</Link>
   <Text style={styles.eyebrow}>ASK J.BINK</Text>
   <Text style={styles.title}>What are you in the mood for?</Text>
   <Text style={styles.copy}>J.Bink's guided preview now considers flavor preferences and saved My Bar ingredients. Open-ended AI chat is still in development.</Text>
   <View style={styles.card}><Text style={styles.copy}>Welcome! Tell me what flavors you like, or choose a drink below.</Text></View>
   {messages.map((item,index)=><View key={index} style={styles.card}>
     <Text style={styles.eyebrow}>{item.from==="guest"?"YOU":"J.BINK"}</Text>
     <Text style={styles.copy}>{item.text}</Text>
     {item.mood ? <Link href={{pathname:"/first-pour",params:{mood:item.mood}}} style={styles.link}>OPEN GUIDED RECIPE →</Link> : null}
   </View>)}
   <Text style={styles.eyebrow}>{ready ? `${10-used} OF 10 COMPLIMENTARY RESPONSES REMAIN` : "LOADING PREVIEW"}</Text>
   {used>=10 ? <View style={styles.card}><Text style={styles.title}>Good taste deserves an encore.</Text><Text style={styles.copy}>You have enjoyed your ten complimentary guided responses. Founder’s Edition and expanded J.Bink conversations are coming soon. No purchase is required to continue exploring recipes and Academy.</Text><Link href="/experience" style={styles.link}>KEEP EXPLORING →</Link></View> : <>
   <TextInput ref={input} editable={ready} maxLength={500} accessibilityLabel="Message J.Bink" value={draft} onChangeText={setDraft} onSubmitEditing={send} returnKeyType="send" placeholder="Ask J.Bink a question..." placeholderTextColor="#BDB4BE" style={styles.input}/>
   <Pressable accessibilityRole="button" disabled={!ready} onPress={send} style={styles.button}><Text style={styles.buttonText}>SEND MESSAGE →</Text></Pressable>
   <Text style={styles.eyebrow}>TRY ASKING J.BINK</Text>
   <Text style={styles.copy}>Tap a question to fill your message, then send when ready. Each reply uses one of your ten complimentary responses. For My Bar suggestions, add ingredients first.</Text>
   {previewQuestions.map(question=><Pressable key={question} accessibilityRole="button" disabled={!ready} onPress={()=>{setDraft(question);input.current?.focus();}} style={styles.choice}><Text style={styles.copy}>{question}</Text></Pressable>)}
   </>}
   <Text style={styles.eyebrow}>CHOOSE A MOOD</Text>
   {choices.map(item=><Link key={item.mood} href={{pathname:"/first-pour",params:{mood:item.mood}}} style={styles.choice}>{item.label} →</Link>)}
   <Link href="/my-bar" style={styles.link}>VISIT MY BAR →</Link>
   <Link href="/academy" style={styles.link}>EXPLORE BARCHEMY ACADEMY →</Link>
 </ScrollView>;
}
const styles=StyleSheet.create({
 page:{flex:1,backgroundColor:"#120F14"},
 content:{padding:24,paddingTop:55,paddingBottom:60},
 eyebrow:{color:"#D6A84F",fontSize:12,fontWeight:"700",letterSpacing:2,marginTop:22},
 title:{color:"#F4E9D0",fontSize:29,fontWeight:"800",marginTop:12,marginBottom:16},
 copy:{color:"#F4E9D0",fontSize:16,lineHeight:24,marginTop:8},
 card:{backgroundColor:"#211A25",padding:18,borderRadius:15,marginTop:14},
 input:{color:"#F4E9D0",backgroundColor:"#211A25",borderWidth:1,borderColor:"#D6A84F",borderRadius:12,padding:16,marginTop:22,fontSize:16},
 button:{backgroundColor:"#D6A84F",padding:17,borderRadius:12,marginTop:12},
 buttonText:{color:"#120F14",fontWeight:"800",textAlign:"center"},
 link:{color:"#D6A84F",fontWeight:"700",marginTop:19},
 choice:{color:"#F4E9D0",backgroundColor:"#211A25",padding:18,marginTop:10,borderRadius:12,overflow:"hidden",fontWeight:"700"}
});
