// DiscreetRoute IV - original implementation; GTA IV public ScriptHookDotNet API.
// Route layout verified offline against CE 1.2.0.59. Read-only game memory.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using GTA;
using GTA.Native;

public sealed class GtaLiveFootRoute : Script {
 [DllImport("kernel32.dll", SetLastError=true)] static extern bool ReadProcessMemory(IntPtr process,IntPtr address,byte[] buffer,int size,out IntPtr read);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern int GetPrivateProfileInt(string section,string key,int value,string file);
 [DllImport("GtaLiveFootRoute.Native.dll",CallingConvention=CallingConvention.Cdecl)] static extern int RouteRenderStart();
 [DllImport("GtaLiveFootRoute.Native.dll",CallingConvention=CallingConvention.Cdecl)] static extern void RouteWorldBegin();
 [DllImport("GtaLiveFootRoute.Native.dll",CallingConvention=CallingConvention.Cdecl)] static extern int RouteWorldSubmit(int slot,float[] xyz,int count,uint color,float width,float range,float[] player,int viewport);
 [DllImport("GtaLiveFootRoute.Native.dll",CallingConvention=CallingConvention.Cdecl)] static extern void RouteWorldEnd();
 [DllImport("GtaLiveFootRoute.Native.dll",CallingConvention=CallingConvention.Cdecl)] static extern void RouteWorldClear();
 [DllImport("GtaLiveFootRoute.Native.dll",CallingConvention=CallingConvention.Cdecl)] static extern void RouteBeamSettings(float height,int opacity);
 readonly float[] playerData=new float[3];
 int viewport;double updateMs;int updateCount;
 readonly Stopwatch updateWatch=new Stopwatch();
 readonly IntPtr process=new IntPtr(-1); // pseudo-handle stays valid through garbage collection
 readonly List<Route> routes=new List<Route>();
 readonly Dictionary<long,float> groundCache=new Dictionary<long,float>();
 readonly Pointer groundZ=new Pointer(typeof(float));
 IntPtr routeBase; bool enabled=true, ready; int drawLog; int lastLog; string lastStatus="";
 readonly string ini=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"scripts","DiscreetRouteIV.ini");
 readonly string log=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"scripts","GtaLiveFootRoute.log");
 float range=100, width=.45f; int alpha=217;
 sealed class Route { public List<Vector3> points=new List<Vector3>(); public Color color; public float[] xyz; }
 public GtaLiveFootRoute(){
  Interval=150;
  range=Math.Max(20,Math.Min(200,GetPrivateProfileInt("Route","Distance",100,ini)));
  width=Math.Max(5,Math.Min(80,GetPrivateProfileInt("Route","WidthCentimeters",45,ini)))*.01f;
  alpha=Math.Max(10,Math.Min(255,GetPrivateProfileInt("Route","Opacity",217,ini)));
  enabled=GetPrivateProfileInt("Route","Enabled",1,ini)!=0;
  RouteBeamSettings(Math.Max(0,Math.Min(1000,GetPrivateProfileInt("Beam","HeightCentimeters",250,ini)))*.01f,
                    Math.Max(0,Math.Min(150,GetPrivateProfileInt("Beam","Opacity",60,ini))));
  ready=FindRoutes()&&RouteRenderStart()!=0;
  Log(ready?"Started; native GPS buffers detected":"Unsupported GPS layout; no game memory modified; route drawing disabled");
  Tick+=Update;
 }
 void Log(string s){try{File.AppendAllText(log,DateTime.Now.ToString("s")+" "+s+Environment.NewLine);}catch(IOException){}catch(UnauthorizedAccessException){}}
 byte[] Read(IntPtr addr,int size){byte[] b=new byte[size];IntPtr n;if(!ReadProcessMemory(process,addr,b,size,out n)||n.ToInt64()!=size)throw new IOException("Cannot read GPS buffer");return b;}
 bool FindRoutes(){
  try{
   ProcessModule module=Process.GetCurrentProcess().MainModule;
   byte[] b=Read(module.BaseAddress,module.ModuleMemorySize);
   // lea ecx,[eax+routeBase]; call UpdateRoute; inc esi; cmp esi,2; jl loop
   int found=-1;
   for(int i=0;i<b.Length-20;i++){
    if(b[i]!=0x8d||b[i+1]!=0x88||b[i+6]!=0xe8||b[i+11]!=0x46||b[i+12]!=0x83||b[i+13]!=0xfe||b[i+14]!=2||b[i+15]!=0x7c)continue;
    int target=i+11+BitConverter.ToInt32(b,i+7);
    if(target<0||target>b.Length-0x200)continue;
    byte[] prologue={0x55,0x8b,0xec,0x83,0xe4,0xf0,0x83,0xec,0x18,0x56,0x8b,0xf1,0x57,0xf6,0x86,0x78,0x0d,0,0,2};
    bool match=true;for(int j=0;j<prologue.Length;j++)if(b[target+j]!=prologue[j]){match=false;break;}
    if(!match)continue;
    // Validate known stride in same caller, not just an executable version number.
    bool stride=false;for(int j=Math.Max(0,i-60);j<i-5;j++)if(b[j]==0x69&&b[j+1]==0xc0&&BitConverter.ToInt32(b,j+2)==0xdb0)stride=true;
    if(!stride)continue;
    uint address=BitConverter.ToUInt32(b,i+2),start=unchecked((uint)module.BaseAddress.ToInt32());
    if(address<start||((ulong)address+0x1b60)>(ulong)start+(uint)b.Length)continue;
    if(found!=-1)return false;found=i;routeBase=new IntPtr(unchecked((int)address));
   }
   return found!=-1;
  }catch(Exception ex){Log("GPS detection: "+ex.Message);return false;}
 }
 void Key(object sender,GTA.KeyEventArgs e){if(e.Key==Keys.F7){enabled=!enabled;routes.Clear();RouteWorldClear();Game.DisplayText(enabled?"Ligne GPS activee":"Ligne GPS masquee");}}
 bool RoadVehicle(){
  if(!GtaLiveChaos.IsActive||!enabled||!ready||Function.Call<bool>("IS_PAUSE_MENU_ACTIVE")||Function.Call<bool>("IS_NETWORK_SESSION"))return false;
  Ped ped=Player.Character;
  if(ped==null||!ped.Exists()||ped.isDead||ped.isInVehicle())return false;
  
  return true;
 }
 static bool Valid(Vector3 p){return !float.IsNaN(p.X)&&!float.IsNaN(p.Y)&&!float.IsNaN(p.Z)&&Math.Abs(p.X)<20000&&Math.Abs(p.Y)<20000&&Math.Abs(p.Z)<3000;}
 static float Distance(Vector3 a,Vector3 b){float x=a.X-b.X,y=a.Y-b.Y,z=a.Z-b.Z;return (float)Math.Sqrt(x*x+y*y+z*z);}
 static Vector3 Lerp(Vector3 a,Vector3 b,float t){return new Vector3(a.X+(b.X-a.X)*t,a.Y+(b.Y-a.Y)*t,a.Z+(b.Z-a.Z)*t);}
 Vector3 Ground(Vector3 p){
  long x=(long)Math.Round(p.X*4)+131072,y=(long)Math.Round(p.Y*4)+131072,z=(long)Math.Round(p.Z*4)+131072;
  long key=(x<<36)|(y<<18)|z;float g;
  if(!groundCache.TryGetValue(key,out g)){
   Function.Call("GET_GROUND_Z_FOR_3D_COORD",p.X,p.Y,p.Z+1.5f,groundZ);
   g=(float)groundZ;if(float.IsNaN(g)||Math.Abs(g-p.Z)>=3)g=p.Z;
   if(groundCache.Count>4096)groundCache.Clear();groundCache[key]=g;
  }
  p.Z=g;
  p.Z+=.06f;return p;
 }
 static Vector3[] RoundCorners(Vector3[] points){
  var result=new List<Vector3>();result.Add(points[0]);
  for(int i=1;i<points.Length-1;i++){
   Vector3 a=points[i-1],b=points[i],c=points[i+1];
   float incoming=Distance(a,b),outgoing=Distance(b,c);
   if(incoming<.05f||outgoing<.05f){result.Add(b);continue;}
   float dot=((b.X-a.X)*(c.X-b.X)+(b.Y-a.Y)*(c.Y-b.Y)+(b.Z-a.Z)*(c.Z-b.Z))/(incoming*outgoing);
   if(dot>.97f||dot<-.85f){result.Add(b);continue;}
   float trim=Math.Min(5f,Math.Min(incoming,outgoing)*.3f);
   Vector3 entry=Lerp(b,a,trim/incoming),exit=Lerp(b,c,trim/outgoing);
   result.Add(entry);
   for(int j=1;j<=5;j++){float t=j/5f;Vector3 q=Lerp(Lerp(entry,b,t),Lerp(b,exit,t),t);result.Add(q);}
  }
  result.Add(points[points.Length-1]);return result.ToArray();
 }
 void Update(object sender,EventArgs args){
  routes.Clear(); updateWatch.Restart();RouteWorldBegin();
  try{
   if(!RoadVehicle()){if(lastStatus!="hidden"){lastStatus="hidden";Log("Hidden: live inactive, in vehicle or paused");}return;}
   Vector3 player=Player.Character.Position;
   playerData[0]=player.X;playerData[1]=player.Y;playerData[2]=player.Z;
   float lookahead=Math.Max(range,Math.Min(200,Player.Character.Velocity.Length()*4f+60));
   if(viewport==0){Pointer id=new Pointer(typeof(int));Function.Call("GET_GAME_VIEWPORT_ID",id);viewport=(int)id;}
   string status="";
   for(int slot=0;slot<2;slot++){
    byte[] b=Read(IntPtr.Add(routeBase,slot*0xdb0),0xdb0);
    int count=BitConverter.ToInt32(b,0xd60),state=BitConverter.ToInt32(b,0xd64);
    if(count<2||count>200||(state!=2&&state!=3&&state!=5))continue;
    uint raw=BitConverter.ToUInt32(b,0xd74);
    Route route=new Route();
    // Native route colour is packed AARRGGBB, as consumed by the radar renderer.
    route.color=Color.FromArgb(alpha,(int)((raw>>16)&255),(int)((raw>>8)&255),(int)(raw&255));
    Vector3[] path=new Vector3[count];bool valid=true;
    for(int i=0;i<count;i++){path[i]=new Vector3(BitConverter.ToSingle(b,i*16),BitConverter.ToSingle(b,i*16+4),BitConverter.ToSingle(b,i*16+8));if(!Valid(path[i])){valid=false;break;}}
    if(!valid)continue;
    path=RoundCorners(path);count=path.Length;
    // Start at nearest position on the polyline, avoiding already-driven sections.
    int nearest=0;float best=float.MaxValue,bestT=0;
    for(int i=0;i<count-1;i++){
     Vector3 a=path[i],c=path[i+1];float x=c.X-a.X,y=c.Y-a.Y,z=c.Z-a.Z;
     float denom=x*x+y*y+z*z;if(denom<.01f)continue;
     float t=Math.Max(0,Math.Min(1,((player.X-a.X)*x+(player.Y-a.Y)*y+(player.Z-a.Z)*z)/denom));
     float dist=Distance(player,Lerp(a,c,t));if(dist<best){best=dist;nearest=i;bestT=t;}
    }
    if(best>45)continue;
    Vector3 from=Lerp(path[nearest],path[nearest+1],bestT);float walked=0;
    route.points.Add(Ground(from));
    for(int i=nearest+1;i<count&&walked<lookahead;i++){
     Vector3 end=path[i];float length=Distance(from,end);
     if(length<.001f){from=end;continue;}
     // Native GPS compresses straight roads into long segments. Sample only
     // the visible portion instead of rejecting a valid segment over 400 m.
     float travel=Math.Min(length,lookahead-walked);
     int steps=Math.Max(1,(int)Math.Ceiling(travel/4));
     for(int j=1;j<=steps;j++){
      Vector3 p=Lerp(from,end,(travel/length)*j/steps);
      route.points.Add(Ground(p));
     }
     walked=Math.Min(lookahead,walked+travel);
     from=end;
    }
    if(route.points.Count>1){
     route.xyz=new float[route.points.Count*3];
     for(int i=0;i<route.points.Count;i++){route.xyz[i*3]=route.points[i].X;route.xyz[i*3+1]=route.points[i].Y;route.xyz[i*3+2]=route.points[i].Z;}
     if(RouteWorldSubmit(slot,route.xyz,route.points.Count,unchecked((uint)route.color.ToArgb()),width,lookahead,playerData,viewport)!=0)routes.Add(route);
    }
    status+="slot="+slot+" points="+route.points.Count+" color=0x"+raw.ToString("X8")+" ";
   }
   if(Environment.TickCount-lastLog>3000 && status!=lastStatus){lastStatus=status;lastLog=Environment.TickCount;Log(status.Length>0?status:"No active route");}
  }catch(Exception ex){routes.Clear();if(Environment.TickCount-lastLog>5000){lastLog=Environment.TickCount;Log("Update: "+ex.Message);}}
  finally{
   RouteWorldEnd();updateWatch.Stop();updateMs+=updateWatch.Elapsed.TotalMilliseconds;updateCount++;
   if(Environment.TickCount-drawLog>10000){drawLog=Environment.TickCount;Log("Perf update="+(updateMs/Math.Max(1,updateCount)).ToString("F3")+" ms; fps="+Game.FPS.ToString("F1"));updateMs=0;updateCount=0;}
  }
 }
}

