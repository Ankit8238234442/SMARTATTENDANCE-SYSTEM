let studentsData = JSON.parse(localStorage.getItem("studentsData")||'{"10":[],"11":[],"12":[]}');
let attendanceData = JSON.parse(localStorage.getItem("attendanceData")||'{}');
let users = JSON.parse(localStorage.getItem("users")||'{}');

const dateDiv = document.getElementById("todayDate");
dateDiv.innerText = `📅 Today: ${new Date().toDateString()}`;

// ===== AUTH =====
function signup(){
  const username=document.getElementById("username").value.trim();
  const password=document.getElementById("password").value.trim();
  if(!username||!password){alert("Fill all fields");return;}
  if(password.length<10){alert("Password min 10 chars");return;}
  users[username]={password,email:username};
  localStorage.setItem("users",JSON.stringify(users));
  alert("✅ Signed Up Successfully"); login();
}
function login(){
  const username=document.getElementById("username").value.trim();
  const password=document.getElementById("password").value.trim();
  if(users[username]&&users[username].password===password){
    document.getElementById("authSection").style.display="none";
    document.getElementById("adminSection").style.display="block";
    document.getElementById("attendanceSection").style.display="block";
    loadAttendance();
  }else alert("❌ Invalid username/password");
}
function forgotPassword(){alert("Implement EmailJS OTP logic");}

// ===== ADMIN =====
function addStudent(){
  const cls=document.getElementById("classSelect").value;
  const name=document.getElementById("newStudentName").value.toUpperCase().trim();
  const phone=document.getElementById("newStudentPhone").value.trim();
  if(!cls||!name||!phone){alert("Fill all fields");return;}
  studentsData[cls].push({name,phone});
  localStorage.setItem("studentsData",JSON.stringify(studentsData));
  loadAttendance();
}
function loadAttendance(){
  const cls=document.getElementById("classSelect").value || '12';
  const table=document.getElementById("attendanceTable");
  table.innerHTML='<tr><th>ROLL NO</th><th>STUDENT NAME</th><th>PRESENT</th></tr>';
  studentsData[cls].forEach((s,i)=>{
    const row=table.insertRow();
    row.insertCell(0).innerText=i+1;
    row.insertCell(1).innerText=s.name;
    const cb=row.insertCell(2).appendChild(document.createElement("input"));
    cb.type="checkbox";
  });
  populateMonthSelect();
}
function uploadLogo(event){
  const reader=new FileReader();
  reader.onload=function(){document.getElementById("logoImg").src=reader.result; localStorage.setItem("customLogo",reader.result);}
  reader.readAsDataURL(event.target.files[0]);
}

// ===== ATTENDANCE =====
function saveAttendance(){
  const cls=document.getElementById("classSelect").value||'12';
  const table=document.getElementById("attendanceTable");
  const todayKey=new Date().toISOString().slice(0,10);
  attendanceData[cls]=attendanceData[cls]||{};
  const daily=[];
  for(let i=1;i<table.rows.length;i++)
    daily.push({present:table.rows[i].cells[2].querySelector("input").checked});
  attendanceData[cls][todayKey]=daily;
  localStorage.setItem("attendanceData",JSON.stringify(attendanceData));
  alert("✅ Attendance Saved");
  autoSendAbsentMessages();
}

// ===== AUTOMATIC WHATSAPP =====
function autoSendAbsentMessages(){
  const cls=document.getElementById("classSelect").value||'12';
  const todayKey=new Date().toISOString().slice(0,10);
  if(!attendanceData[cls]||!attendanceData[cls][todayKey]) return;
  const daily=attendanceData[cls][todayKey];
  const absentStudents=[];
  daily.forEach((s,i)=>{
    if(!s.present) absentStudents.push({name:studentsData[cls][i].name,phone:studentsData[cls][i].phone});
  });
  if(absentStudents.length===0){alert("✅ All Present");return;}
  fetch("https://yourserver.onrender.com/sendAbsentMessages",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({absentStudents})
  }).then(res=>res.json()).then(data=>{
    if(data.success) alert(`✅ Messages sent to ${data.sent} absent students`);
    else alert("❌ Failed to send");
  }).catch(err=>{alert("❌ Error sending"); console.log(err);});
}

// ===== MONTHLY EXCEL =====
function populateMonthSelect(){
  const monthSelect=document.getElementById("monthSelect");
  monthSelect.innerHTML='';
  const monthNames=["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];
  monthNames.forEach(m=>{const o=document.createElement("option");o.value=m;o.text=m;monthSelect.add(o);});
}
function downloadMonthlyReport(){
  const cls=document.getElementById("classSelect").value||'12';
  const month=document.getElementById("monthSelect").value;
  if(!month){alert("Select Month"); return;}
  const data=[["DATE","ROLL NO","STUDENT NAME","STATUS"]];
  if(!attendanceData[cls]){alert("No data"); return;}
  const monthNames=["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];
  for(const date in attendanceData[cls]){
    const dt=new Date(date);
    if(monthNames[dt.getMonth()]===month){
      attendanceData[cls][date].forEach((s,i)=>{
        data.push([date,i+1,studentsData[cls][i].name,s.present?"PRESENT":"ABSENT"]);
      });
    }
  }
  if(data.length===1){alert("No Data");return;}
  const wb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(data);
  XLSX.utils.book_append_sheet(wb,ws,month);
  XLSX.writeFile(wb,`ATTENDANCE_${cls}_${month}.xlsx`);
}
