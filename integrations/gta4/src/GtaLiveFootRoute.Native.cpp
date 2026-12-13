// DiscreetRoute IV: world-space road ribbon, hardware depth test.
#include <windows.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
// World-space route renderer. D3DHook ABI: Aru's public ScriptHook SDK (sdk/).
// Viewport matrix layout: DK22Pac/plugin-sdk, rage/grcViewport.h.
#include <d3d9.h>
#include <stdio.h>
#include "sdk/Types.h"
#undef DllExport
#define DllExport
#include "sdk/Services/D3DHook.h"

struct WorldRoute {float xyz[768];int count;unsigned color;float width,range;float player[3];};
static WorldRoute displayed[2],pending[2];
static SRWLOCK frameLock=SRWLOCK_INIT;
static int worldViewport=2;static DWORD lastSubmit;
static uint8_t* (__stdcall *findViewport)(int);
static ID3DHookService* renderService;static IDirect3DDevice9* renderDevice;
static IDirect3DStateBlock9* savedState;

static void renderLog(const char* message){
 wchar_t name[MAX_PATH];GetModuleFileNameW(0,name,MAX_PATH);wchar_t* slash=wcsrchr(name,L'\\');if(!slash)return;wcscpy_s(slash,MAX_PATH-(slash-name),L"\\scripts\\GtaLiveFootRoute.Render.log");
 FILE* f=0;if(!_wfopen_s(&f,name,L"ab")&&f){fprintf(f,"%lu %s\r\n",GetTickCount(),message);fclose(f);}
}
static bool worldResolve(){
 if(findViewport)return true;
 uint8_t* base=(uint8_t*)GetModuleHandleW(0);auto nt=(IMAGE_NT_HEADERS*)(base+((IMAGE_DOS_HEADER*)base)->e_lfanew);auto sections=IMAGE_FIRST_SECTION(nt);uint8_t* found=0;
 for(unsigned s=0;s<nt->FileHeader.NumberOfSections;s++){
  if(!(sections[s].Characteristics&IMAGE_SCN_MEM_EXECUTE))continue;
  uint8_t* bytes=base+sections[s].VirtualAddress;size_t n=sections[s].Misc.VirtualSize;
  for(size_t i=0;i+43<n;i++){
   uint8_t* p=bytes+i;
   if(p[0]!=0x0f||p[1]!=0xb7||p[2]!=0x15||p[7]!=0x56||p[8]!=0x33||p[9]!=0xc0||p[10]!=0x57||p[11]!=0x85||p[12]!=0xd2||p[13]!=0x7e)continue;
   const uint8_t middle[]={0x8b,0x7c,0x24,0x0c,0x8b,0x35};
   if(memcmp(p+15,middle,sizeof middle)||p[41]!=0x74||p[42]!=0x0c)continue;
   if(found)return false;found=p;
  }
 }
 if(!found){renderLog("Viewport lookup signature unavailable");return false;}
 findViewport=(uint8_t*(__stdcall*)(int))found;return true;
}
struct WorldVertex {float x,y,z;DWORD color;};
static WorldVertex ribbon[8192];
static float beamHeight=2.5f;static int beamOpacity=60;
static float length2d(float x,float y){return sqrtf(x*x+y*y);}
static void edge(const WorldRoute& r,int index,float& x,float& y){
 int before=index?index-1:0,after=index+1<r.count?index+1:r.count-1;
 float dx=r.xyz[after*3]-r.xyz[before*3],dy=r.xyz[after*3+1]-r.xyz[before*3+1];float len=length2d(dx,dy);
 x=len>.001f?-dy/len*r.width*.5f:0;y=len>.001f?dx/len*r.width*.5f:0;
}
static DWORD pointColor(const WorldRoute& r,int i){
 float dx=r.xyz[i*3]-r.player[0],dy=r.xyz[i*3+1]-r.player[1],dz=r.xyz[i*3+2]-r.player[2];float distance=sqrtf(dx*dx+dy*dy+dz*dz);
 float fade=fminf(1.f,fmaxf(0.f,(r.range-distance)/20.f));fade*=fminf(1.f,fmaxf(0.f,(distance-2.f)/3.f));
 return ((DWORD)(((r.color>>24)&255)*fade)<<24)|(r.color&0xffffff);
}
static int fillRibbon(const WorldRoute* routes){
 int total=0;
 for(int slot=0;slot<2;slot++){
  const WorldRoute& r=routes[slot];
  for(int i=1;i<r.count&&total+12<=8192;i++){
   const float* a=r.xyz+(i-1)*3;const float* b=r.xyz+i*3;
   float dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];if(dx*dx+dy*dy+dz*dz>100.f)continue;
   float ax,ay,bx,by;edge(r,i-1,ax,ay);edge(r,i,bx,by);
   DWORD ca=pointColor(r,i-1),cb=pointColor(r,i);
   WorldVertex al={a[0]+ax,a[1]+ay,a[2],ca},ar={a[0]-ax,a[1]-ay,a[2],ca};
   WorldVertex bl={b[0]+bx,b[1]+by,b[2],cb},br={b[0]-bx,b[1]-by,b[2],cb};
   ribbon[total++]=al;ribbon[total++]=ar;ribbon[total++]=bl;
   ribbon[total++]=bl;ribbon[total++]=ar;ribbon[total++]=br;
   // Vertical world-space light curtain: same depth test as the road ribbon.
   // Vertex alpha fades continuously to zero at the top; no scene lighting.
   if(beamHeight>0.f&&beamOpacity>0){
    int sourceAlpha=(r.color>>24)&255;if(sourceAlpha<1)continue;
    DWORD ba=(ca&0xffffff)|((DWORD)(((ca>>24)&255)*beamOpacity/sourceAlpha)<<24);
    DWORD bb=(cb&0xffffff)|((DWORD)(((cb>>24)&255)*beamOpacity/sourceAlpha)<<24);
    WorldVertex lowA={a[0],a[1],a[2],ba},lowB={b[0],b[1],b[2],bb};
    WorldVertex highA={a[0],a[1],a[2]+beamHeight,ba&0xffffff},highB={b[0],b[1],b[2]+beamHeight,bb&0xffffff};
    ribbon[total++]=lowA;ribbon[total++]=lowB;ribbon[total++]=highA;
    ribbon[total++]=highA;ribbon[total++]=lowB;ribbon[total++]=highB;
   }
  }
 }
 return total;
}
#include <d3dcompiler.h>
static IDirect3DVertexShader9* routeVS;static IDirect3DPixelShader9* routePS;
static bool routeShaders(IDirect3DDevice9* d){
 if(routeVS&&routePS)return true;
 HMODULE lib=LoadLibraryW(L"d3dcompiler_47.dll");if(!lib)return false;
 auto compile=(decltype(&D3DCompile))GetProcAddress(lib,"D3DCompile");if(!compile){FreeLibrary(lib);return false;}
 const char* code="row_major float4x4 view:register(c0);row_major float4x4 projection:register(c4);struct O{float4 p:POSITION;float4 c:COLOR0;float w:TEXCOORD0;};O vs(float4 p:POSITION,float4 c:COLOR0){O o;o.p=mul(mul(p,view),projection);o.w=o.p.w;o.c=c;return o;}";
 ID3DBlob *b=0,*e=0;HRESULT hr=compile(code,strlen(code),0,0,0,"vs","vs_3_0",0,0,&b,&e);if(e)e->Release();
 if(SUCCEEDED(hr)){hr=d->CreateVertexShader((DWORD*)b->GetBufferPointer(),&routeVS);b->Release();}
 if(FAILED(hr)){FreeLibrary(lib);return false;}
 code="float4 params:register(c0);struct O{float4 c:COLOR0;float z:DEPTH;};O ps(float4 c:COLOR0,float w:TEXCOORD0){O o;o.c=c;o.z=params.z>0.5?log2(max(w,params.x)/params.x)/log2(params.y/params.x):(params.w+params.x/w);return o;}";
 b=0;e=0;hr=compile(code,strlen(code),0,0,0,"ps","ps_3_0",0,0,&b,&e);if(e)e->Release();
 if(SUCCEEDED(hr)){hr=d->CreatePixelShader((DWORD*)b->GetBufferPointer(),&routePS);b->Release();}FreeLibrary(lib);return SUCCEEDED(hr);
}

static void renderWorld(IDirect3DDevice9* device){
 if(!findViewport||GetTickCount()-lastSubmit>1000)return;
 WorldRoute snapshot[2];AcquireSRWLockShared(&frameLock);memcpy(snapshot,displayed,sizeof snapshot);ReleaseSRWLockShared(&frameLock);
 if(snapshot[0].count<2&&snapshot[1].count<2)return;
 uint8_t* viewport=findViewport(worldViewport);if(!viewport)return;
 uint8_t* data=viewport+0x10;
 D3DMATRIX view,projection,identity={};identity._11=identity._22=identity._33=identity._44=1;
 bool matrixFound=false;
 // Locate the perspective projection and preceding affine view matrix.
 // CE stores these at viewport+0x1D0 and +0x190; validate instead of
 // trusting the older SDK's different layout.
 for(int offset=0x80;offset<=0x240;offset+=0x40){
  D3DMATRIX candidate;memcpy(&candidate,data+offset,sizeof candidate);
  if(candidate._11<=.01f||candidate._11>=100.f||candidate._22<=.01f||candidate._22>=100.f)continue;
  if(fabsf(candidate._14)>.001f||fabsf(candidate._24)>.001f||fabsf(candidate._44)>.001f)continue;
  if(fabsf(fabsf(candidate._34)-1.f)>.001f||fabsf(candidate._43)<.00001f||fabsf(candidate._43)>5.f)continue;
  D3DMATRIX affine;memcpy(&affine,data+offset-0x40,sizeof affine);
  if(fabsf(affine._14)>.001f||fabsf(affine._24)>.001f||fabsf(affine._34)>.001f||fabsf(affine._44-1.f)>.001f)continue;
  view=affine;projection=candidate;matrixFound=true;break;
 }
 if(!matrixFound)return;
 if(!isfinite(projection._11)||fabsf(projection._11)<.01f||fabsf(projection._11)>100.f)return;
 IDirect3DSurface9* depth=0;IDirect3DSurface9* color=0;D3DSURFACE_DESC dd={},cd={};
 device->GetDepthStencilSurface(&depth);device->GetRenderTarget(0,&color);
 if(depth)depth->GetDesc(&dd);if(color)color->GetDesc(&cd);
 int vertices=fillRibbon(snapshot);
 if(color)color->Release();
 if(!depth||dd.Width!=cd.Width||dd.Height!=cd.Height||vertices<3){if(depth)depth->Release();return;}
 depth->Release();
 if(!savedState&&FAILED(device->CreateStateBlock(D3DSBT_ALL,&savedState)))return;
 if(FAILED(savedState->Capture()))return;
 device->SetVertexShader(0);device->SetPixelShader(0);
 device->SetFVF(D3DFVF_XYZ|D3DFVF_DIFFUSE);
 device->SetTransform(D3DTS_WORLD,&identity);device->SetTransform(D3DTS_VIEW,&view);device->SetTransform(D3DTS_PROJECTION,&projection);
 device->SetTexture(0,0);device->SetTexture(1,0);
 device->SetTextureStageState(0,D3DTSS_COLOROP,D3DTOP_SELECTARG1);device->SetTextureStageState(0,D3DTSS_COLORARG1,D3DTA_DIFFUSE);
 device->SetTextureStageState(0,D3DTSS_ALPHAOP,D3DTOP_SELECTARG1);device->SetTextureStageState(0,D3DTSS_ALPHAARG1,D3DTA_DIFFUSE);
 device->SetTextureStageState(1,D3DTSS_COLOROP,D3DTOP_DISABLE);
 device->SetRenderState(D3DRS_LIGHTING,FALSE);device->SetRenderState(D3DRS_FOGENABLE,FALSE);
 device->SetRenderState(D3DRS_CULLMODE,D3DCULL_NONE);device->SetRenderState(D3DRS_STENCILENABLE,FALSE);
 device->SetRenderState(D3DRS_SCISSORTESTENABLE,FALSE);device->SetRenderState(D3DRS_CLIPPLANEENABLE,0);
 device->SetRenderState(D3DRS_ALPHATESTENABLE,FALSE);device->SetRenderState(D3DRS_ALPHABLENDENABLE,TRUE);
 device->SetRenderState(D3DRS_SEPARATEALPHABLENDENABLE,FALSE);device->SetRenderState(D3DRS_BLENDOP,D3DBLENDOP_ADD);
 device->SetRenderState(D3DRS_SRCBLEND,D3DBLEND_SRCALPHA);device->SetRenderState(D3DRS_DESTBLEND,D3DBLEND_INVSRCALPHA);
 device->SetRenderState(D3DRS_COLORWRITEENABLE,15);device->SetRenderState(D3DRS_ZENABLE,D3DZB_TRUE);device->SetRenderState(D3DRS_ZWRITEENABLE,FALSE);
 bool reversed=projection._43>0.f;
 device->SetRenderState(D3DRS_ZFUNC,reversed?D3DCMP_GREATEREQUAL:D3DCMP_LESSEQUAL);
 if(!routeShaders(device)){savedState->Apply();return;}
 device->SetVertexShader(routeVS);device->SetPixelShader(routePS);
 device->SetVertexShaderConstantF(0,(const float*)&view,4);device->SetVertexShaderConstantF(4,(const float*)&projection,4);
 float enginePlanes[4]={};device->GetPixelShaderConstantF(128,enginePlanes,1);
 bool logDepth=enginePlanes[0]>.001f&&enginePlanes[0]<2.f&&enginePlanes[1]>100.f&&enginePlanes[1]<100000.f;
 float nearPlane=logDepth?enginePlanes[0]:projection._43/projection._33;
 float farPlane=logDepth?enginePlanes[1]:projection._43/(projection._33+1.f);
 float params[4]={logDepth?nearPlane:projection._43,farPlane,logDepth?1.f:0.f,-projection._33};
 device->SetPixelShaderConstantF(0,params,1);
 static bool planesLogged=false;if(!planesLogged){planesLogged=true;char msg[200];sprintf_s(msg,"Route depth log=%d planes=%g,%g c128=%g,%g",logDepth,nearPlane,farPlane,enginePlanes[0],enginePlanes[1]);renderLog(msg);}
 HRESULT drawResult=device->DrawPrimitiveUP(D3DPT_TRIANGLELIST,vertices/3,ribbon,sizeof(WorldVertex));
 if(FAILED(drawResult))renderLog("World ribbon draw failed");
 savedState->Apply();
}
class WorldHook:public ID3DDeviceHook {
public:
 void OnCreateDevice(IDirect3DDevice9* device,D3DPRESENT_PARAMETERS*)override{renderDevice=device;renderLog("Device acquired");}
 void OnResetDevice(IDirect3DDevice9* device,D3DPRESENT_PARAMETERS*)override{renderDevice=device;}
 void OnLostDevice(IDirect3DDevice9*)override{if(savedState){savedState->Release();savedState=0;}}
 void OnDestroyDevice(IDirect3DDevice9*)override{if(savedState){savedState->Release();savedState=0;}renderDevice=0;if(routeVS){routeVS->Release();routeVS=0;}if(routePS){routePS->Release();routePS=0;}}
 void OnRender(IDirect3DDevice9* device)override{
  __try{renderWorld(device);}__except(EXCEPTION_EXECUTE_HANDLER){renderLog("Render binding failed; world line skipped");}
 }
};
static WorldHook worldHook;
extern "C" __declspec(dllexport) int __cdecl RouteRenderStart(){
 if(renderService)return 1;
 if(!worldResolve())return 0;
 auto request=(IService*(__cdecl*)(const char*))GetProcAddress(GetModuleHandleW(L"ScriptHook.dll"),"?RequestService@ScriptHookManager@@SAPAVIService@@PBD@Z");
 if(!request){renderLog("ScriptHook D3D service export absent");return 0;}
 renderService=static_cast<ID3DHookService*>(request("D3DHook"));if(!renderService){renderLog("ScriptHook D3D service absent");return 0;}
 renderService->AddDeviceHook(&worldHook);renderLog("World renderer registered");return 1;
}
extern "C" __declspec(dllexport) void __cdecl RouteWorldBegin(){memset(pending,0,sizeof pending);}
extern "C" __declspec(dllexport) int __cdecl RouteWorldSubmit(int slot,const float* xyz,int count,unsigned color,float width,float range,const float* player,int viewport){
 if(slot<0||slot>1||count<2||count>256)return 0;
 WorldRoute& r=pending[slot];memcpy(r.xyz,xyz,count*3*sizeof(float));r.count=count;r.color=color;r.width=width;r.range=range;memcpy(r.player,player,3*sizeof(float));worldViewport=viewport;return 1;
}
extern "C" __declspec(dllexport) void __cdecl RouteWorldEnd(){AcquireSRWLockExclusive(&frameLock);memcpy(displayed,pending,sizeof displayed);lastSubmit=GetTickCount();ReleaseSRWLockExclusive(&frameLock);}
extern "C" __declspec(dllexport) void __cdecl RouteWorldClear(){AcquireSRWLockExclusive(&frameLock);memset(displayed,0,sizeof displayed);ReleaseSRWLockExclusive(&frameLock);}

extern "C" __declspec(dllexport) void __cdecl RouteBeamSettings(float height,int opacity){
 beamHeight=isfinite(height)?fminf(10.f,fmaxf(0.f,height)):0.f;
 beamOpacity=opacity<0?0:(opacity>150?150:opacity);
}
