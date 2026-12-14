"""Analyze Phase 7.12 detector outputs; no MediaPipe inference is run here."""
from __future__ import annotations
import os, csv
from collections import Counter
from pathlib import Path
import numpy as np
import pandas as pd

EXP = Path(__file__).resolve().parent
ROOT = EXP.parents[2]
ART = EXP / "artifacts"
os.environ.setdefault("MPLCONFIGDIR", str(ART / ".mplconfig"))
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import cv2

def load_sample():
    return pd.read_csv(EXP / "sample.csv")

def extract_wrist(lm):
    w = lm[lm.landmark_id == 0].copy()
    if w.empty:
        return w.assign(track_id=pd.Series(dtype=int), disp=pd.Series(dtype=float))
    w = w.sort_values(["config_id", "video_id", "frame_index", "hand_index"]).copy()
    w["track_id"] = -1
    w["disp"] = np.nan
    next_id = 0
    for (cfg, vid), group in w.groupby(["config_id", "video_id"], sort=False):
        prev = []
        for frame, fg in group.groupby("frame_index", sort=True):
            used = set(); current=[]
            for ix, r in fg.iterrows():
                candidates=[]
                for j, (tid, px, py, pframe) in enumerate(prev):
                    gap = int(frame)-pframe-1
                    if j in used or gap > 4: continue
                    d=float(np.hypot(r.x-px,r.y-py))
                    if d < .25: candidates.append((d,j,tid))
                if candidates:
                    d,j,tid=min(candidates); used.add(j)
                    w.at[ix,"track_id"]=tid; w.at[ix,"disp"]=d
                else:
                    tid=next_id; next_id+=1; w.at[ix,"track_id"]=tid
                current.append((int(w.at[ix,"track_id"]),float(r.x),float(r.y),int(frame)))
            prev=current
    return w

def smooth_sequence(labels, radius=2):
    vals=list(labels); out=[]
    for i in range(len(vals)):
        window=[v for v in vals[max(0,i-radius):i+radius+1] if v in ("Left","Right")]
        if not window: out.append(""); continue
        counts=Counter(window); high=max(counts.values())
        tied=[k for k,v in counts.items() if v==high]
        # Stable tie policy avoids artificial flips from hash/set ordering.
        preferred=out[-1] if out else vals[i]
        out.append(preferred if preferred in tied else (vals[i] if vals[i] in tied else sorted(tied)[0]))
    return out

def run():
    (ART / "figures").mkdir(parents=True, exist_ok=True)
    sample=load_sample(); frames=pd.read_csv(ART/"experiment_frames.csv")
    lm=pd.read_csv(ART/"experiment_landmarks.csv")
    tracks=extract_wrist(lm)
    # Use decoded-frame lengths from the full baseline run; the source CSV's
    # container frame counts can over-report for these variable-frame-rate clips.
    decoded_lengths=(frames[frames.config_id=="baseline"].groupby("video_id").frame_index.max()+1).to_dict()
    frame_rows=[]; interp_rows=[]
    for (cfg,vid),f in frames.groupby(["config_id","video_id"],sort=False):
        s=sample[sample.video_id==vid].iloc[0]
        f=f.sort_values("frame_index").copy(); n=len(f)
        # Mid-gesture excludes the first/last 15% of the clip, consistently with 7.11.
        clip_len=int(decoded_lengths[vid])
        mid=f[(f.frame_index >= .15*clip_len) & (f.frame_index < .85*clip_len)]
        det=f.num_hands>=1; ge2=f.num_hands>=2
        miss=f.num_hands==0
        track=tracks[(tracks.config_id==cfg)&(tracks.video_id==vid)]
        disp=track.disp.dropna()
        losses=int(((f.num_hands.shift(1)>=1)&miss).sum())
        raw_switch=0; assoc_switch=0; smooth_switch=0
        # Detector label-set switches and identity-linked label switches.
        prev=None
        for r in f[det].itertuples():
            labs=tuple(sorted(x for x in (r.hand0_handedness,r.hand1_handedness) if isinstance(x,str) and x))
            if prev is not None and labs!=prev: raw_switch+=1
            prev=labs
        for _,g in track.groupby("track_id"):
            g=g.sort_values("frame_index"); labels=list(g.handedness.fillna(""))
            assoc_switch += sum(a!=b for a,b in zip(labels,labels[1:]) if a and b)
            sm=smooth_sequence(labels)
            smooth_switch += sum(a!=b for a,b in zip(sm,sm[1:]) if a and b)
        # Count short gaps bracketed by the same associated wrist track.
        gaps=[]
        for tid,g in track.groupby("track_id"):
            ix=sorted(g.frame_index.astype(int).tolist())
            gaps.extend(b-a-1 for a,b in zip(ix,ix[1:]) if 1 <= b-a-1 <= 8)
        interp_summaries={}
        for maxgap in (2,4):
            eligible=[g for g in gaps if g<=maxgap]
            interp_summaries[maxgap]=(len(eligible),sum(eligible))
        frame_rows.append({"config_id":cfg,"video_id":vid,"gloss":s.gloss,"signer":int(s.signer),
          "resolution":s.resolution,"evaluated_frames":n,"detected_frames":int(det.sum()),
          "detection_rate":float(det.mean()) if n else np.nan,
          "mid_frames":len(mid),"mid_missing_frames":int((mid.num_hands==0).sum()),
          "mid_missing_rate":float((mid.num_hands==0).mean()) if len(mid) else np.nan,
          "two_hand_frames":int(ge2.sum()),"two_hand_rate":float(ge2.mean()) if n else np.nan,
          "track_losses":losses,"raw_handedness_switches":raw_switch,
          "track_associated_label_switches":assoc_switch,"majority_smoothed_switches":smooth_switch,
          "matched_wrist_steps":len(disp),"mean_wrist_displacement":float(disp.mean()) if len(disp) else np.nan,
          "wrist_jump_count_gt_0_15":int((disp>.15).sum()),
          "mean_infer_ms":float(pd.to_numeric(f.infer_ms,errors="coerce").mean()),
          "total_infer_s":float(pd.to_numeric(f.infer_ms,errors="coerce").sum())/1000,
          "gaps_interpolatable_max2":interp_summaries[2][0],"estimated_points_max2":interp_summaries[2][1],
          "gaps_interpolatable_max4":interp_summaries[4][0],"estimated_points_max4":interp_summaries[4][1]})
    metrics=pd.DataFrame(frame_rows)
    metrics.to_csv(ART/"experiment_metrics_by_video.csv",index=False)
    group=metrics.groupby("config_id",sort=False)
    comp=group.agg(videos=("video_id","nunique"),evaluated_frames=("evaluated_frames","sum"),
      detection_rate=("detected_frames","sum"),mid_frames=("mid_frames","sum"),
      mid_missing_frames=("mid_missing_frames","sum"),two_hand_frames=("two_hand_frames","sum"),
      track_losses=("track_losses","sum"),raw_handedness_switches=("raw_handedness_switches","sum"),
      associated_label_switches=("track_associated_label_switches","sum"),
      smoothed_label_switches=("majority_smoothed_switches","sum"),
      matched_wrist_steps=("matched_wrist_steps","sum"),mean_wrist_displacement=("mean_wrist_displacement","mean"),
      wrist_jumps=("wrist_jump_count_gt_0_15","sum"),mean_infer_ms=("mean_infer_ms","mean"),total_infer_s=("total_infer_s","sum"),
      gaps_max2=("gaps_interpolatable_max2","sum"),estimated_points_max2=("estimated_points_max2","sum"),
      gaps_max4=("gaps_interpolatable_max4","sum"),estimated_points_max4=("estimated_points_max4","sum")).reset_index()
    comp["detection_rate"]/=comp.evaluated_frames
    comp["mid_missing_rate"]=comp.mid_missing_frames/comp.mid_frames
    comp["two_hand_rate"]=comp.two_hand_frames/comp.evaluated_frames
    specs={"baseline":(.5,.5,.5,"orig",1),"det_low":(.35,.5,.5,"orig",1),
      "presence_low":(.5,.35,.5,"orig",1),"tracking_low":(.5,.5,.35,"orig",1),
      "balanced_high":(.65,.65,.65,"orig",1),"baseline_focus":(.5,.5,.5,"orig",1),
      "unsharp_focus":(.5,.5,.5,"unsharp",1),"clahe_focus":(.5,.5,.5,"clahe",1),
      "gamma12_focus":(.5,.5,.5,"gamma12",1),"stride2_focus":(.5,.5,.5,"orig",2)}
    comp["detection_threshold"]=comp.config_id.map(lambda k:specs[k][0])
    comp["presence_threshold"]=comp.config_id.map(lambda k:specs[k][1])
    comp["tracking_threshold"]=comp.config_id.map(lambda k:specs[k][2])
    comp["preprocessing"]=comp.config_id.map(lambda k:specs[k][3])
    comp["frame_stride"]=comp.config_id.map(lambda k:specs[k][4])
    comp.to_csv(ART/"configuration_comparison.csv",index=False)
    # Stride comparison uses identical even-index frames from baseline and
    # the stride-2 run, so detection rates are measured over the same moments.
    base_even=frames[(frames.config_id=="baseline")&(frames.frame_index%2==0)]
    stride=frames[frames.config_id=="stride2_focus"]
    paired=base_even[base_even.video_id.isin(stride.video_id)].merge(
      stride[["video_id","frame_index","num_hands"]],on=["video_id","frame_index"],
      suffixes=("_baseline","_stride2"))
    sampling=[]
    for vid,g in paired.groupby("video_id"):
      s=sample[sample.video_id==vid].iloc[0]; clip_len=int(decoded_lengths[vid])
      mid=g[(g.frame_index>=.15*clip_len)&(g.frame_index<.85*clip_len)]
      sampling.append({"video_id":vid,"gloss":s.gloss,"signer":int(s.signer),
        "paired_frames":len(g),"baseline_detection_rate":float((g.num_hands_baseline>=1).mean()),
        "stride2_detection_rate":float((g.num_hands_stride2>=1).mean()),
        "baseline_mid_missing_rate":float((mid.num_hands_baseline==0).mean()),
        "stride2_mid_missing_rate":float((mid.num_hands_stride2==0).mean()),
        "baseline_two_hand_frames":int((g.num_hands_baseline>=2).sum()),
        "stride2_two_hand_frames":int((g.num_hands_stride2>=2).sum())})
    pd.DataFrame(sampling).to_csv(ART/"sampling_comparison.csv",index=False)
    signer=metrics.groupby(["config_id","signer"],as_index=False).agg(
      videos=("video_id","nunique"),evaluated_frames=("evaluated_frames","sum"),
      detected_frames=("detected_frames","sum"),mid_frames=("mid_frames","sum"),
      mid_missing_frames=("mid_missing_frames","sum"),two_hand_frames=("two_hand_frames","sum"),
      track_losses=("track_losses","sum"),handedness_switches=("raw_handedness_switches","sum"),
      wrist_jumps=("wrist_jump_count_gt_0_15","sum"),mean_infer_ms=("mean_infer_ms","mean")
    )
    signer["detection_rate"]=signer.detected_frames/signer.evaluated_frames
    signer["mid_missing_rate"]=signer.mid_missing_frames/signer.mid_frames
    signer["two_hand_rate"]=signer.two_hand_frames/signer.evaluated_frames
    signer.to_csv(ART/"experiment_metrics_by_signer.csv",index=False)
    geometry=[]
    for (cfg,vid,tid),g in tracks.groupby(["config_id","video_id","track_id"]):
      labels=set(str(x) for x in g.handedness.dropna() if str(x) in ("Left","Right"))
      xs=pd.to_numeric(g.x,errors="coerce").dropna()
      if len(xs)<2: continue
      geometry.append({"config_id":cfg,"video_id":vid,"track_id":int(tid),
        "frames":len(g),"crosses_image_midline":bool(xs.min()<.5 and xs.max()>=.5),
        "detector_label_flip":len(labels)>1,"raw_labels":"|".join(sorted(labels)),
        "image_x_min":float(xs.min()),"image_x_max":float(xs.max()),
        "interpretation":"image-side only; anatomical laterality indeterminate"})
    geo=pd.DataFrame(geometry)
    if not geo.empty:
      geo.groupby("config_id",as_index=False).agg(tracks=("track_id","count"),
        tracks_crossing_image_midline=("crosses_image_midline","sum"),
        tracks_with_detector_label_flip=("detector_label_flip","sum")).to_csv(
          ART/"geometry_laterality_summary.csv",index=False)
      geo.to_csv(ART/"geometry_laterality_by_track.csv",index=False)
    # Interpolation ledger preserves observed/missing provenance and records
    # only bracketed short gaps; no estimated point is added to detection counts.
    with (ART/"interpolation_gap_ledger.csv").open("w",newline="",encoding="utf-8") as out:
      w=csv.writer(out); w.writerow(["config_id","video_id","track_id","start_frame","end_frame","missing_frames","max_gap_2_eligible","max_gap_4_eligible","status"])
      for (cfg,vid,tid),g in tracks.groupby(["config_id","video_id","track_id"]):
        ix=sorted(g.frame_index.astype(int).tolist())
        for a,b in zip(ix,ix[1:]):
          gap=b-a-1
          if gap>0:
            w.writerow([cfg,vid,tid,a,b,gap,gap<=2,gap<=4,"estimated_only_in_derived_view" if gap<=4 else "left_missing"])
    # A long-form trajectory file keeps raw values and estimated points
    # explicitly distinct; interpolated values never enter detector metrics.
    with (ART/"interpolated_wrist_trajectories.csv").open("w",newline="",encoding="utf-8") as out:
      w=csv.writer(out); w.writerow(["config_id","video_id","track_id","frame_index","max_gap_policy","x","y","provenance"])
      for (cfg,vid,tid),g in tracks.groupby(["config_id","video_id","track_id"]):
        g=g.sort_values("frame_index"); obs=list(g.itertuples())
        for r in obs:
          w.writerow([cfg,vid,tid,int(r.frame_index),0,r.x,r.y,"observed"])
        for a,b in zip(obs,obs[1:]):
          gap=int(b.frame_index-a.frame_index)-1
          for maxgap in (2,4):
            if 0<gap<=maxgap:
              for j in range(1,gap+1):
                alpha=j/(gap+1)
                w.writerow([cfg,vid,tid,int(a.frame_index)+j,maxgap,
                  float(a.x+(b.x-a.x)*alpha),float(a.y+(b.y-a.y)*alpha),"estimated_linear"])
    # Interpolate every landmark coordinate as a derived series. `num_hands`
    # remains the original observation flag, and source identifies estimates.
    with (ART/"interpolated_landmarks.csv").open("w",newline="",encoding="utf-8") as out:
      w=csv.writer(out); w.writerow(["config_id","video_id","track_id","frame_index","hand_index","landmark_id","x","y","z","max_gap_policy","detection_present","provenance"])
      for (cfg,vid), wrists in tracks.groupby(["config_id","video_id"]):
        clip=lm[(lm.config_id==cfg)&(lm.video_id==vid)]
        flags=frames[(frames.config_id==cfg)&(frames.video_id==vid)].set_index("frame_index").num_hands
        for tid,g in wrists.groupby("track_id"):
          g=g.sort_values("frame_index"); obs=list(g.itertuples())
          for r in obs:
            block=clip[(clip.frame_index==r.frame_index)&(clip.hand_index==r.hand_index)]
            for p in block.itertuples():
              w.writerow([cfg,vid,tid,int(r.frame_index),int(r.hand_index),int(p.landmark_id),p.x,p.y,p.z,0,True,"observed"])
          for a,b in zip(obs,obs[1:]):
            gap=int(b.frame_index-a.frame_index)-1
            if gap<=0 or gap>4: continue
            ba=clip[(clip.frame_index==a.frame_index)&(clip.hand_index==a.hand_index)].sort_values("landmark_id")
            bb=clip[(clip.frame_index==b.frame_index)&(clip.hand_index==b.hand_index)].sort_values("landmark_id")
            for policy in (2,4):
              if gap>policy: continue
              for j in range(1,gap+1):
                alpha=j/(gap+1); frame=int(a.frame_index)+j
                for pa,pb in zip(ba.itertuples(),bb.itertuples()):
                  w.writerow([cfg,vid,tid,frame,"",int(pa.landmark_id),
                    float(pa.x+(pb.x-pa.x)*alpha),float(pa.y+(pb.y-pa.y)*alpha),
                    float(pa.z+(pb.z-pa.z)*alpha),policy,False,"estimated_linear"])
    # Figures use aggregate statistics and face-free tight wrist crops only.
    fig,ax=plt.subplots(figsize=(10,5)); ax.bar(comp.config_id,comp.detection_rate,color="#4b87c8"); ax.set_ylim(0,1); ax.set_ylabel("Detection rate"); ax.tick_params(axis="x",rotation=30); ax.set_title("Phase 7.12 detection rate by configuration"); fig.tight_layout(); fig.savefig(ART/"figures/config_detection_rates.png",dpi=150); plt.close(fig)
    # Per-video movement trace: observed samples stay visible; dashed lines
    # show linear estimates only across gaps <=2 and <=4 frames.
    candidates=tracks[(tracks.config_id=="baseline") & (tracks.video_id=="s1_l23_s10")]
    if not candidates.empty:
      top=candidates.track_id.value_counts().idxmax(); g=candidates[candidates.track_id==top].sort_values("frame_index")
      fig,ax=plt.subplots(figsize=(10,4)); ax.plot(g.frame_index,g.x,"o-",label="observed wrist x")
      for maxgap,color in ((2,"#e28b26"),(4,"#7952a3")):
        for a,b in zip(g.itertuples(),list(g.itertuples())[1:]):
          gap=int(b.frame_index-a.frame_index)-1
          if 0<gap<=maxgap:
            xx=np.arange(a.frame_index,b.frame_index+1); yy=np.linspace(a.x,b.x,len(xx))
            ax.plot(xx,yy,"--",color=color,alpha=.7,label=f"linear estimate, gap ≤{maxgap}" if a==list(g.itertuples())[0] else None)
      ax.set_xlabel("Decoded frame index"); ax.set_ylabel("Normalized wrist x"); ax.set_title("Observed and short-gap interpolated wrist trajectory (Berangkat)"); ax.legend(); fig.tight_layout(); fig.savefig(ART/"figures/interpolation_example.png",dpi=150); plt.close(fig)
    # The two previously documented misses, tightly cropped around the hand
    # location from the nearest detected frame. Crops are kept small enough
    # to exclude faces and are never expanded to a full participant frame.
    sample_by_id=sample.set_index("video_id")
    fig,axes=plt.subplots(1,2,figsize=(8,4))
    for ax,(vid,target,title) in zip(axes,[("s1_l23_s10",19,"Berangkat · mid-gesture miss"),("s0_l6_s4",63,"Maaf · one-frame loss")]):
      row=sample_by_id.loc[vid]; cap=cv2.VideoCapture(str(ROOT/"rangkai-ai"/"dataset"/row.file)); img=None
      for _ in range(target+1):
        ok,img=cap.read()
        if not ok: img=None; break
      cap.release()
      near=lm[(lm.config_id=="baseline")&(lm.video_id==vid)]
      near=near[near.landmark_id==0]
      nearest=int(near.iloc[(near.frame_index-target).abs().to_numpy().argmin()].frame_index)
      hand=lm[(lm.config_id=="baseline")&(lm.video_id==vid)&(lm.frame_index==nearest)]
      if img is None or hand.empty:
        ax.axis("off"); continue
      h,wid=img.shape[:2]; x0p=float(hand.x.min()*wid); x1p=float(hand.x.max()*wid); y0p=float(hand.y.min()*h); y1p=float(hand.y.max()*h)
      cx=(x0p+x1p)/2; cy=(y0p+y1p)/2
      side=max(100,int(max(x1p-x0p,y1p-y0p)*1.35)); side=min(side,int(min(wid,h)*.16))
      x0=max(0,min(wid-side,int(cx-side/2))); y0=max(0,min(h-side,int(cy-side/2)))
      crop=cv2.cvtColor(img[y0:y0+side,x0:x0+side],cv2.COLOR_BGR2RGB)
      ax.imshow(crop); ax.set_title(title); ax.axis("off")
    fig.suptitle("Face-free crops around Phase 7.11 miss locations"); fig.tight_layout(); fig.savefig(ART/"figures/motion_blur_crops.png",dpi=150); plt.close(fig)
    print(comp.to_string(index=False))
    print(f"Wrote metrics and figures under {ART}")

if __name__=="__main__": run()
